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