from datetime import date

import pytest
from flask import Flask
from flask_jwt_extended import JWTManager, create_access_token

from app.extensions import db
from app.api.users.routes import bp
from app.api.errors import register_error_handlers
from app.domain.enums import Role, Gender
from app.infrastructure.db.models.user import User


@pytest.fixture
def client_and_tokens():
    app = Flask(__name__)

    app.config.update(
        TESTING=True,
        SQLALCHEMY_DATABASE_URI="sqlite:///:memory:",
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
        JWT_SECRET_KEY="test-secret-key-for-users-only-123456",
    )

    db.init_app(app)
    JWTManager(app)

    register_error_handlers(app)
    app.register_blueprint(bp, url_prefix="/api/users")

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