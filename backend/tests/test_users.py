from datetime import date
import os
from sqlalchemy.engine import make_url

import pytest
from flask import Flask
from flask_jwt_extended import JWTManager, create_access_token

from app.extensions import db
from app.api.users.routes import bp
from app.api.errors import register_error_handlers
from app.api import jwt_callbacks
from app.domain.enums import Role, Gender
from app.infrastructure.db.models.user import User
from app.infrastructure.db.models.location import (
    Location,
    Rating,
    Favorite,
)
from app.infrastructure.db.models.catch import Catch
from app.application.users import author_service
from app.infrastructure.cache import listings_cache
from app.api.reports.routes import bp as reports_bp
from app.application.reports import service as report_service
from app.application.users import service as users_service

from datetime import timedelta
from flask_jwt_extended import decode_token

from app.extensions import socketio
from app.infrastructure.realtime import events
from app.infrastructure.cache.redis_client import KEYS

from app.infrastructure.email import sender

@pytest.fixture
def queued_emails(monkeypatch):
    emails = []

    def fake_submit(fn, *args, **kwargs):
        emails.append((fn, args, kwargs))

    monkeypatch.setattr(sender, "submit", fake_submit)

    return emails

@pytest.fixture
def client_and_tokens(queued_emails, monkeypatch):
    database_url = os.getenv("TEST_USERS_DATABASE_URL")

    if not database_url:
        pytest.fail("Nije podešen TEST_USERS_DATABASE_URL.")

    url = make_url(database_url)

    if (
        url.drivername != "mysql+mysqlconnector"
        or url.database != "drskt1users"
        or url.username != "drs_test"
    ):
        pytest.fail("Testovi zahtevaju posebnu MySQL testnu bazu.")

    app = Flask(__name__)

    app.config.update(
        TESTING=True,
        SQLALCHEMY_DATABASE_URI=database_url,
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
        JWT_SECRET_KEY="test-secret-key-for-users-only-123456",
        SMTP_HOST="localhost",
        SMTP_PORT=1025,
        SMTP_FROM="ribolov@test.rs",
        SMTP_USERNAME="",
        SMTP_PASSWORD="",
        SMTP_USE_TLS=False,
    )

    db.init_app(app)

    jwt_manager = JWTManager(app)

    fake_redis = FakeRedis()
    monkeypatch.setattr(
        jwt_callbacks,
        "get_redis",
        lambda: fake_redis,
    )

    jwt_callbacks.register_jwt_callbacks(jwt_manager)
    monkeypatch.setattr(
        users_service,
        "invalidate_listings",
        lambda: None,
    )

    register_error_handlers(app)
    app.register_blueprint(bp, url_prefix="/api/users")
    app.register_blueprint(reports_bp, url_prefix="/api/reports")

    tokens = {}

    with app.app_context():
        db.create_all()

        for role in Role:
            user = User(
                first_name="Test",
                last_name="Korisnik",
                email=f"{role.value}@test.rs",
                password_hash="test-hash",
                birth_date=date(2000, 1, 1),
                gender=Gender.DRUGO.value,
                country="Srbija",
                street="Test ulica",
                street_number="1",
                role=role.value,
            )

            db.session.add(user)
            db.session.flush()

            tokens[role] = create_access_token(
                identity=str(user.id),
                additional_claims={"role": role.value},
            )

        db.session.commit()

    yield app.test_client(), tokens

    with app.app_context():
        db.session.remove()
        db.drop_all()


def auth_header(token):
    return {"Authorization": f"Bearer {token}"}


def test_create_author_request(client_and_tokens):
    client, tokens = client_and_tokens

    response = client.post(
        "/api/users/author-requests",
        headers=auth_header(tokens[Role.RIBOLOVAC]),
    )

    assert response.status_code == 201
    assert response.json["status"] == "na_cekanju"
    assert response.json["rejection_reason"] is None


def test_duplicate_author_request(client_and_tokens):
    client, tokens = client_and_tokens
    headers = auth_header(tokens[Role.RIBOLOVAC])

    first = client.post(
        "/api/users/author-requests",
        headers=headers,
    )

    second = client.post(
        "/api/users/author-requests",
        headers=headers,
    )

    assert first.status_code == 201
    assert second.status_code == 409


@pytest.mark.parametrize("role", [Role.ADMIN, Role.AUTOR])
def test_forbidden_author_request(client_and_tokens, role):
    client, tokens = client_and_tokens

    response = client.post(
        "/api/users/author-requests",
        headers=auth_header(tokens[role]),
    )

    assert response.status_code == 403


def test_get_my_author_request(client_and_tokens):
    client, tokens = client_and_tokens
    headers = auth_header(tokens[Role.RIBOLOVAC])

    created = client.post(
        "/api/users/author-requests",
        headers=headers,
    )

    response = client.get(
        "/api/users/author-requests/me",
        headers=headers,
    )

    assert created.status_code == 201
    assert response.status_code == 200
    assert response.json["id"] == created.json["id"]
    assert response.json["status"] == "na_cekanju"


def test_no_author_request(client_and_tokens):
    client, tokens = client_and_tokens

    response = client.get(
        "/api/users/author-requests/me",
        headers=auth_header(tokens[Role.RIBOLOVAC]),
    )

    assert response.status_code == 200
    assert response.json is None


def test_unauthenticated_author_request(client_and_tokens):
    client, _ = client_and_tokens

    response = client.post("/api/users/author-requests")

    assert response.status_code == 401

def test_admin_list_users(client_and_tokens):
    client, tokens = client_and_tokens

    response = client.get(
        "/api/users",
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 200
    assert len(response.json) == 3
    assert all("password_hash" not in user for user in response.json)


def test_admin_list_author_requests(client_and_tokens):
    client, tokens = client_and_tokens

    created = client.post(
        "/api/users/author-requests",
        headers=auth_header(tokens[Role.RIBOLOVAC]),
    )

    response = client.get(
        "/api/users/author-requests",
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert created.status_code == 201
    assert response.status_code == 200
    assert len(response.json) == 1
    assert response.json[0]["id"] == created.json["id"]


@pytest.mark.parametrize("role", [Role.RIBOLOVAC, Role.AUTOR])
@pytest.mark.parametrize(
    "path",
    ["/api/users", "/api/users/author-requests"],
)
def test_admin_list_forbidden(client_and_tokens, role, path):
    client, tokens = client_and_tokens

    response = client.get(
        path,
        headers=auth_header(tokens[role]),
    )

    assert response.status_code == 403

def create_pending_request(client, tokens):
    response = client.post(
        "/api/users/author-requests",
        headers=auth_header(tokens[Role.RIBOLOVAC]),
    )

    assert response.status_code == 201
    return response.json


def find_user_by_role(client, tokens, role):
    response = client.get(
        "/api/users",
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 200

    return next(
        user for user in response.json
        if user["role"] == role.value
    )

def test_approve_author_request(client_and_tokens):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    response = client.patch(
        f"/api/users/author-requests/{item['id']}",
        json={"status": "odobren"},
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 200
    assert response.json["status"] == "odobren"
    assert response.json["decided_at"] is not None

    users_response = client.get(
        "/api/users",
        headers=auth_header(tokens[Role.ADMIN]),
    )

    user = next(
        user for user in users_response.json
        if user["id"] == item["user_id"]
    )

    assert user["role"] == "autor"

    repeated = client.post(
        "/api/users/author-requests",
        headers=auth_header(tokens[Role.RIBOLOVAC]),
    )

    assert repeated.status_code == 403


def test_reject_author_request(client_and_tokens):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    response = client.patch(
        f"/api/users/author-requests/{item['id']}",
        json={
            "status": "odbijen",
            "rejection_reason": "Nedovoljno iskustva",
        },
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 200
    assert response.json["status"] == "odbijen"
    assert response.json["rejection_reason"] == "Nedovoljno iskustva"

    user = find_user_by_role(client, tokens, Role.RIBOLOVAC)
    assert user["id"] == item["user_id"]


def test_reject_without_reason(client_and_tokens):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    response = client.patch(
        f"/api/users/author-requests/{item['id']}",
        json={"status": "odbijen"},
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 400


def test_invalid_request_status(client_and_tokens):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    response = client.patch(
        f"/api/users/author-requests/{item['id']}",
        json={"status": "nepostojeci_status"},
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 400


def test_decide_request_twice(client_and_tokens):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    url = f"/api/users/author-requests/{item['id']}"
    headers = auth_header(tokens[Role.ADMIN])

    first = client.patch(
        url,
        json={"status": "odobren"},
        headers=headers,
    )

    second = client.patch(
        url,
        json={"status": "odobren"},
        headers=headers,
    )

    assert first.status_code == 200
    assert second.status_code == 409


def test_decide_nonexistent_request(client_and_tokens):
    client, tokens = client_and_tokens

    response = client.patch(
        "/api/users/author-requests/999999",
        json={"status": "odobren"},
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 404


def test_decide_request_forbidden(client_and_tokens):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    response = client.patch(
        f"/api/users/author-requests/{item['id']}",
        json={"status": "odobren"},
        headers=auth_header(tokens[Role.RIBOLOVAC]),
    )

    assert response.status_code == 403

def test_delete_user(client_and_tokens):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    user_id = item["user_id"]
    headers = auth_header(tokens[Role.ADMIN])

    response = client.delete(
        f"/api/users/{user_id}",
        headers=headers,
    )

    assert response.status_code == 204

    users_response = client.get(
        "/api/users",
        headers=headers,
    )

    assert all(
        user["id"] != user_id
        for user in users_response.json
    )

    requests_response = client.get(
        "/api/users/author-requests",
        headers=headers,
    )

    assert requests_response.json == []


def test_delete_admin_forbidden(client_and_tokens):
    client, tokens = client_and_tokens
    admin = find_user_by_role(client, tokens, Role.ADMIN)

    response = client.delete(
        f"/api/users/{admin['id']}",
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 403


def test_delete_nonexistent_user(client_and_tokens):
    client, tokens = client_and_tokens

    response = client.delete(
        "/api/users/999999",
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 404


def test_delete_user_forbidden(client_and_tokens):
    client, tokens = client_and_tokens
    user = find_user_by_role(client, tokens, Role.RIBOLOVAC)

    response = client.delete(
        f"/api/users/{user['id']}",
        headers=auth_header(tokens[Role.RIBOLOVAC]),
    )

    assert response.status_code == 403

class FakeRedis:
    def __init__(self):
        self.blocked = set()

    def exists(self, key):
        return key in self.blocked


@pytest.fixture
def websocket_setup(client_and_tokens, monkeypatch):
    client, tokens = client_and_tokens
    app = client.application

    fake_redis = FakeRedis()

    monkeypatch.setattr(
        events,
        "get_redis",
        lambda: fake_redis,
    )

    socketio.init_app(app)
    events.register_realtime_handlers(app)

    connections = []

    def connect(auth=None):
        connection = socketio.test_client(app, auth=auth)
        connections.append(connection)
        return connection

    yield client, tokens, connect, fake_redis

    for connection in connections:
        if connection.is_connected():
            connection.disconnect()


def block_token(client, fake_redis, token):
    with client.application.app_context():
        payload = decode_token(token)

    fake_redis.blocked.add(
        KEYS.JWT_BLOCKLIST.format(jti=payload["jti"])
    )

def test_websocket_only_admin_receives_request(websocket_setup):
    client, tokens, connect, _ = websocket_setup

    admin = connect({"token": tokens[Role.ADMIN]})
    fisherman = connect({"token": tokens[Role.RIBOLOVAC]})
    author = connect({"token": tokens[Role.AUTOR]})

    assert admin.is_connected()
    assert fisherman.is_connected()
    assert author.is_connected()

    item = create_pending_request(client, tokens)

    received = admin.get_received()

    notifications = [
        event for event in received
        if event["name"] == "author_request:new"
    ]

    assert len(notifications) == 1
    assert notifications[0]["args"][0]["id"] == item["id"]

    assert fisherman.get_received() == []
    assert author.get_received() == []

@pytest.mark.parametrize("auth", [None, {"token": "invalid-token"}])
def test_websocket_invalid_token(websocket_setup, auth):
    _, _, connect, _ = websocket_setup

    connection = connect(auth)

    assert not connection.is_connected()


def test_websocket_revoked_token(websocket_setup):
    client, tokens, connect, fake_redis = websocket_setup

    token = tokens[Role.ADMIN]
    block_token(client, fake_redis, token)

    connection = connect({"token": token})

    assert not connection.is_connected()


def test_websocket_expired_token(websocket_setup):
    client, tokens, connect, _ = websocket_setup

    admin = find_user_by_role(client, tokens, Role.ADMIN)

    with client.application.app_context():
        expired_token = create_access_token(
            identity=str(admin["id"]),
            additional_claims={"role": "admin"},
            expires_delta=timedelta(seconds=-1),
        )

    connection = connect({"token": expired_token})

    assert not connection.is_connected()


def test_websocket_role_mismatch(websocket_setup):
    client, tokens, connect, _ = websocket_setup

    user = find_user_by_role(client, tokens, Role.RIBOLOVAC)

    with client.application.app_context():
        token = create_access_token(
            identity=str(user["id"]),
            additional_claims={"role": "admin"},
        )

    connection = connect({"token": token})

    assert not connection.is_connected()


def test_websocket_revoked_after_connect(websocket_setup):
    client, tokens, connect, fake_redis = websocket_setup

    token = tokens[Role.ADMIN]
    admin = connect({"token": token})

    assert admin.is_connected()

    block_token(client, fake_redis, token)

    create_pending_request(client, tokens)

    assert not admin.is_connected()


def test_websocket_expired_after_connect(websocket_setup, monkeypatch):
    client, tokens, connect, _ = websocket_setup

    admin = connect({"token": tokens[Role.ADMIN]})

    assert admin.is_connected()

    monkeypatch.setattr(events, "time", lambda: float("inf"))

    create_pending_request(client, tokens)

    assert not admin.is_connected()

def test_approval_queues_email(client_and_tokens, queued_emails):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    response = client.patch(
        f"/api/users/author-requests/{item['id']}",
        json={"status": "odobren"},
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 200
    assert len(queued_emails) == 1

    fn, args, _ = queued_emails[0]
    settings, recipient, subject, text = args

    assert fn is sender.send_email
    assert recipient == "ribolovac@test.rs"
    assert "odobren" in subject
    assert settings["port"] == 1025


def test_rejection_queues_email(client_and_tokens, queued_emails):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    response = client.patch(
        f"/api/users/author-requests/{item['id']}",
        json={
            "status": "odbijen",
            "rejection_reason": "Nedovoljno iskustva",
        },
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 200
    assert len(queued_emails) == 1

    fn, args, _ = queued_emails[0]
    settings, recipient, subject, text = args

    assert fn is sender.send_email
    assert recipient == "ribolovac@test.rs"
    assert "odbijen" in subject
    assert "Nedovoljno iskustva" in text


def test_invalid_decision_does_not_queue_email(
    client_and_tokens, queued_emails
):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    response = client.patch(
        f"/api/users/author-requests/{item['id']}",
        json={"status": "odbijen"},
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 400
    assert queued_emails == []


def test_repeated_decision_does_not_queue_second_email(
    client_and_tokens, queued_emails
):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    url = f"/api/users/author-requests/{item['id']}"
    headers = auth_header(tokens[Role.ADMIN])

    first = client.patch(
        url, json={"status": "odobren"}, headers=headers
    )

    second = client.patch(
        url, json={"status": "odobren"}, headers=headers
    )

    assert first.status_code == 200
    assert second.status_code == 409
    assert len(queued_emails) == 1


def test_email_failure_does_not_rollback_decision(
    client_and_tokens, monkeypatch
):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    def failing_submit(*args, **kwargs):
        raise RuntimeError("Worker nije dostupan")

    monkeypatch.setattr(sender, "submit", failing_submit)

    response = client.patch(
        f"/api/users/author-requests/{item['id']}",
        json={"status": "odobren"},
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 200
    assert response.json["status"] == "odobren"

    saved = client.get(
        "/api/users/author-requests/me",
        headers=auth_header(tokens[Role.RIBOLOVAC]),
    )

    assert saved.json["status"] == "odobren"

@pytest.mark.parametrize("reason", ["   ", 123, "a" * 1001])
def test_invalid_rejection_reason(
    client_and_tokens, queued_emails, reason
):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    response = client.patch(
        f"/api/users/author-requests/{item['id']}",
        json={
            "status": "odbijen",
            "rejection_reason": reason,
        },
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 400
    assert queued_emails == []

    saved = client.get(
        "/api/users/author-requests/me",
        headers=auth_header(tokens[Role.RIBOLOVAC]),
    )

    assert saved.json["status"] == "na_cekanju"


def test_rejection_reason_max_length(client_and_tokens):
    client, tokens = client_and_tokens
    item = create_pending_request(client, tokens)

    reason = "a" * 1000

    response = client.patch(
        f"/api/users/author-requests/{item['id']}",
        json={
            "status": "odbijen",
            "rejection_reason": reason,
        },
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 200
    assert response.json["rejection_reason"] == reason

def test_deleted_user_token_is_rejected(client_and_tokens):
    client, tokens = client_and_tokens

    user = find_user_by_role(client, tokens, Role.RIBOLOVAC)

    user_headers = auth_header(tokens[Role.RIBOLOVAC])
    admin_headers = auth_header(tokens[Role.ADMIN])

    before = client.get(
        "/api/users/author-requests/me",
        headers=user_headers,
    )

    assert before.status_code == 200

    deleted = client.delete(
        f"/api/users/{user['id']}",
        headers=admin_headers,
    )

    assert deleted.status_code == 204

    after = client.get(
        "/api/users/author-requests/me",
        headers=user_headers,
    )

    assert after.status_code == 401
    assert after.json["error"] == (
        "Korisnik ne postoji. Sesija više nije važeća."
    )

    new_request = client.post(
        "/api/users/author-requests",
        headers=user_headers,
    )

    assert new_request.status_code == 401


def test_author_profile_without_locations(client_and_tokens):
    client, tokens = client_and_tokens

    author = find_user_by_role(
        client, tokens, Role.AUTOR
    )

    response = client.get(
        f"/api/users/authors/{author['id']}"
    )

    assert response.status_code == 200

    data = response.json

    assert data["id"] == author["id"]
    assert data["location_count"] == 0
    assert data["average_rating"] is None
    assert data["rating_count"] == 0
    assert data["largest_catch"] is None
    assert data["locations"] == []

    # Javni profil ne sme da otkriva privatne podatke.
    assert "email" not in data
    assert "password_hash" not in data
    assert "street" not in data
    assert "birth_date" not in data


def test_author_profile_not_found(client_and_tokens):
    client, tokens = client_and_tokens

    fisherman = find_user_by_role(
        client, tokens, Role.RIBOLOVAC
    )

    response = client.get("/api/users/authors/999999")
    assert response.status_code == 404

    response = client.get(
        f"/api/users/authors/{fisherman['id']}"
    )

    assert response.status_code == 404


def test_author_profile_statistics(client_and_tokens):
    client, tokens = client_and_tokens

    author = find_user_by_role(
        client, tokens, Role.AUTOR
    )

    fisherman = find_user_by_role(
        client, tokens, Role.RIBOLOVAC
    )

    admin = find_user_by_role(
        client, tokens, Role.ADMIN
    )

    with client.application.app_context():
        first = Location(
            author_id=author["id"],
            name="Dunav",
            latitude=45.25,
            longitude=19.84,
            water_type="reka",
            target_fish=["som"],
            difficulty="pocetnik",
        )

        second = Location(
            author_id=author["id"],
            name="Tisa",
            latitude=45.61,
            longitude=20.03,
            water_type="reka",
            target_fish=["saran"],
            difficulty="srednji",
        )

        db.session.add_all([first, second])
        db.session.flush()

        first_id = first.id
        second_id = second.id

        db.session.add_all([
            Rating(
                user_id=fisherman["id"],
                location_id=first_id,
                value=5,
            ),
            Rating(
                user_id=admin["id"],
                location_id=first_id,
                value=3,
            ),
            Rating(
                user_id=fisherman["id"],
                location_id=second_id,
                value=2,
            ),
            Favorite(
                user_id=fisherman["id"],
                location_id=first_id,
            ),
            Catch(
                user_id=fisherman["id"],
                location_id=first_id,
                species="som",
                weight_kg=12,
                length_cm=100,
                caught_on=date(2026, 12, 20),
            ),
            Catch(
                user_id=fisherman["id"],
                location_id=second_id,
                species="saran",
                weight_kg=3,
                length_cm=45,
                caught_on=date(2026, 12, 21),
            ),
        ])

        db.session.commit()

    response = client.get(
        f"/api/users/authors/{author['id']}",
        headers=auth_header(tokens[Role.RIBOLOVAC]),
    )

    assert response.status_code == 200

    data = response.json

    assert data["location_count"] == 2
    assert data["rating_count"] == 3
    assert data["average_rating"] == 3.33

    assert data["largest_catch"]["species"] == "som"
    assert data["largest_catch"]["weight_kg"] == 12

    locations = {
        item["id"]: item
        for item in data["locations"]
    }

    assert locations[first_id]["rating"]["average"] == 4
    assert locations[first_id]["rating"]["count"] == 2
    assert locations[first_id]["is_favorite"] is True

    assert locations[second_id]["rating"]["average"] == 2
    assert locations[second_id]["is_favorite"] is False


def test_top_authors_ranking_and_cache(
    client_and_tokens,
    monkeypatch,
):
    client, tokens = client_and_tokens

    fisherman = find_user_by_role(
        client, tokens, Role.RIBOLOVAC
    )

    admin = find_user_by_role(
        client, tokens, Role.ADMIN
    )

    class FakeTopAuthorsCache:
        def __init__(self):
            self.values = {}
            self.ttls = {}

        def get(self, key):
            return self.values.get(key)

        def set(self, key, value, ex):
            self.values[key] = value
            self.ttls[key] = ex

    cache = FakeTopAuthorsCache()

    monkeypatch.setattr(
        listings_cache,
        "get_redis",
        lambda: cache,
    )

    scores = [
        [5, 5],
        [5],
        [4],
        [3],
        [2],
        [1],
        [],
    ]

    expected_ids = []

    with client.application.app_context():
        for index, values in enumerate(scores):
            author = User(
                first_name=f"Autor {index + 1}",
                last_name="Test",
                email=f"rank-{index}@example.test",
                password_hash="test-hash",
                birth_date=date(2000, 1, 1),
                gender=Gender.DRUGO.value,
                country="Srbija",
                street="Test ulica",
                street_number="1",
                role=Role.AUTOR.value,
            )

            db.session.add(author)
            db.session.flush()

            expected_ids.append(author.id)

            location = Location(
                author_id=author.id,
                name=f"Lokacija {index + 1}",
                latitude=45.25,
                longitude=19.84,
                water_type="reka",
                target_fish=["som"],
                difficulty="pocetnik",
            )

            db.session.add(location)
            db.session.flush()

            voters = [
                fisherman["id"],
                admin["id"],
            ]

            for voter, value in zip(voters, values):
                db.session.add(
                    Rating(
                        user_id=voter,
                        location_id=location.id,
                        value=value,
                    )
                )

            # Prvi autor ima i jednu neocenjenu lokaciju.
            if index == 0:
                db.session.add(
                    Location(
                        author_id=author.id,
                        name="Dodatna lokacija",
                        latitude=45.26,
                        longitude=19.85,
                        water_type="reka",
                        target_fish=["som"],
                        difficulty="pocetnik",
                    )
                )

        db.session.commit()

    first = client.get("/api/users/authors/top")

    assert first.status_code == 200
    assert len(first.json) == 5

    assert [
        item["id"] for item in first.json
    ] == expected_ids[:5]

    assert first.json[0]["average_rating"] == 5
    assert first.json[0]["rating_count"] == 2
    assert first.json[0]["location_count"] == 2

    assert cache.ttls[KEYS.TOP_AUTHORS] == (
        listings_cache.CACHE_TTL_SECONDS
    )

    # Ako je rezultat u kešu, novi upit nije potreban.
    def unexpected_query():
        pytest.fail("Keširani rezultat nije iskorišćen.")

    monkeypatch.setattr(
        author_service,
        "compute_top_authors",
        unexpected_query,
    )

    second = client.get("/api/users/authors/top")

    assert second.status_code == 200
    assert second.json == first.json


def test_top_authors_without_ratings(
    client_and_tokens,
    monkeypatch,
):
    client, _ = client_and_tokens

    monkeypatch.setattr(
        author_service,
        "get_or_set",
        lambda key, load: load(),
    )

    response = client.get("/api/users/authors/top")

    assert response.status_code == 200
    assert response.json == []

def test_report_stats_and_pdf(client_and_tokens):
    client, tokens = client_and_tokens

    with client.application.app_context():
        author = db.session.scalar(
            db.select(User).where(User.role == Role.AUTOR.value)
        )

        fisherman = db.session.scalar(
            db.select(User).where(
                User.role == Role.RIBOLOVAC.value
            )
        )

        author.first_name = "Đorđe"

        location = Location(
            author_id=author.id,
            name="Test lokacija za izvestaj",
            latitude=45.25,
            longitude=19.85,
            water_type="reka",
            target_fish=["šaran", "som"],
            difficulty="pocetnik",
        )

        db.session.add(location)
        db.session.flush()

        db.session.add(
            Rating(
                user_id=fisherman.id,
                location_id=location.id,
                value=5,
            )
        )

        for species in ["Šaran", "šaran", "Som"]:
            db.session.add(
                Catch(
                    user_id=fisherman.id,
                    location_id=location.id,
                    species=species,
                    weight_kg=2.5,
                    length_cm=40,
                    caught_on=date(2026, 12, 20),
                )
            )

        db.session.commit()

        result = report_service.stats()

        assert result["total_catches"] == 3

        assert result["most_caught_species"] == {
            "species": "šaran",
            "count": 2,
        }

        assert len(result["top_authors"]) == 1

        top_author = result["top_authors"][0]

        assert top_author["id"] == author.id
        assert top_author["average_rating"] == 5.0
        assert top_author["location_count"] == 1

    response = client.get(
        "/api/reports/pdf",
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 200
    assert response.mimetype == "application/pdf"
    assert response.data.startswith(b"%PDF-")
    assert response.data.rstrip().endswith(b"%%EOF")
    assert "attachment" in response.headers["Content-Disposition"]


def test_report_without_data(client_and_tokens):
    client, tokens = client_and_tokens

    with client.application.app_context():
        result = report_service.stats()

        assert result["total_catches"] == 0
        assert result["most_caught_species"] is None
        assert result["top_authors"] == []

    response = client.get(
        "/api/reports/pdf",
        headers=auth_header(tokens[Role.ADMIN]),
    )

    assert response.status_code == 200
    assert response.mimetype == "application/pdf"
    assert response.data.startswith(b"%PDF-")


def test_report_requires_login(client_and_tokens):
    client, _ = client_and_tokens

    response = client.get("/api/reports/pdf")

    assert response.status_code == 401


@pytest.mark.parametrize("role", [Role.RIBOLOVAC, Role.AUTOR])
def test_report_forbidden_for_non_admin(client_and_tokens, role):
    client, tokens = client_and_tokens

    response = client.get(
        "/api/reports/pdf",
        headers=auth_header(tokens[role]),
    )

    assert response.status_code == 403

def test_delete_user_invalidates_listings(
    client_and_tokens,
    monkeypatch,
):
    client, tokens = client_and_tokens

    deleted_keys = []

    class FakeCache:
        def delete(self, *keys):
            deleted_keys.extend(keys)

    monkeypatch.setattr(
        listings_cache,
        "get_redis",
        lambda: FakeCache(),
    )

    monkeypatch.setattr(
        users_service,
        "invalidate_listings",
        listings_cache.invalidate_listings,
    )

    admin = find_user_by_role(
        client, tokens, Role.ADMIN
    )

    author = find_user_by_role(
        client, tokens, Role.AUTOR
    )

    headers = auth_header(tokens[Role.ADMIN])

    forbidden = client.delete(
        f"/api/users/{admin['id']}",
        headers=headers,
    )

    assert forbidden.status_code == 403
    assert deleted_keys == []

    response = client.delete(
        f"/api/users/{author['id']}",
        headers=headers,
    )

    assert response.status_code == 204

    assert set(deleted_keys) == {
        KEYS.POPULAR_LOCATIONS,
        KEYS.TOP_AUTHORS,
    }