"""Celina 4 – upload slika: pravila i ruta POST /api/uploads."""

import io
from types import SimpleNamespace

import pytest
from flask_jwt_extended import create_access_token

from app import create_app
from app.api import jwt_callbacks
from app.config import Config
from app.domain.errors import ValidationError
from app.domain.image_validators import (
    MAX_IMAGE_BYTES,
    detect_image_type,
    validate_image,
)

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
JPG = b"\xff\xd8\xff\xe0" + b"\x00" * 32
WEBP = b"RIFF\x00\x00\x00\x00WEBPVP8 " + b"\x00" * 32


@pytest.mark.parametrize(
    "data, expected",
    [
        (PNG, "png"),
        (JPG, "jpg"),
        (WEBP, "webp"),
        (b"GIF89a....", None),
        (b"", None),
    ],
)
def test_detect_image_type(data, expected):
    assert detect_image_type(data) == expected


def test_validate_image_rejects_empty_big_and_unknown():
    for data in (
        b"",
        b"<html>nije slika</html>",
        PNG + b"\x00" * MAX_IMAGE_BYTES,
    ):
        with pytest.raises(ValidationError) as info:
            validate_image(data)

        assert "file" in info.value.details


class FakeRedis:
    def exists(self, _key):
        return False


@pytest.fixture
def client(tmp_path, monkeypatch):
    class TestConfig(Config):
        TESTING = True
        UPLOAD_FOLDER = str(tmp_path)
        JWT_SECRET_KEY = "test-kljuc-za-upload-dugacak-bar-32-znaka"

    monkeypatch.setattr(
        jwt_callbacks,
        "get_redis",
        lambda: FakeRedis(),
    )

    # Upload testovi ne zavise od stvarne baze korisnika.
    monkeypatch.setattr(
        jwt_callbacks.users,
        "get",
        lambda user_id: (
            SimpleNamespace(id=1, role="ribolovac")
            if user_id == 1
            else None
        ),
    )

    app = create_app(TestConfig)

    with app.app_context():
        token = create_access_token(
            identity="1",
            additional_claims={"role": "ribolovac"},
        )

    return (
        app.test_client(),
        {"Authorization": f"Bearer {token}"},
        tmp_path,
    )


def test_upload_requires_login(client):
    test_client, _, _ = client

    response = test_client.post(
        "/api/uploads",
        data={"file": (io.BytesIO(PNG), "a.png")},
    )

    assert response.status_code == 401


def test_upload_saves_image_and_serves_it(client):
    test_client, headers, folder = client

    response = test_client.post(
        "/api/uploads",
        headers=headers,
        data={"file": (io.BytesIO(PNG), "slika.png")},
    )

    assert response.status_code == 201

    url = response.json["url"]

    assert url.startswith("/api/uploads/")
    assert url.endswith(".png")
    assert len(list(folder.iterdir())) == 1
    assert test_client.get(url).data == PNG


def test_upload_rejects_fake_image(client):
    test_client, headers, folder = client

    response = test_client.post(
        "/api/uploads",
        headers=headers,
        data={"file": (io.BytesIO(b"<script>"), "slika.png")},
    )

    assert response.status_code == 400
    assert "file" in response.json["details"]
    assert list(folder.iterdir()) == []


def test_upload_without_file(client):
    test_client, headers, _ = client

    response = test_client.post(
        "/api/uploads",
        headers=headers,
        data={},
    )

    assert response.status_code == 400