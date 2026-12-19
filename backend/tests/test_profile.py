"""Celina 4 – profil: pravila (bez baze) i servis sa laznim repozitorijumom (bez baze)."""
from datetime import date

import pytest
from werkzeug.security import check_password_hash, generate_password_hash

from app.application.profile.service import ProfileService
from app.domain.errors import ConflictError, NotFoundError, ValidationError
from app.domain.profile_validators import clean_password_change, clean_profile
from app.infrastructure.db.models import User


def make_user(user_id, email, password="Stara123!"):
    user = User(
        first_name="Ana", last_name="Anić", email=email,
        password_hash=generate_password_hash(password), birth_date=date(2000, 1, 15),
        gender="zenski", country="Srbija", street="Glavna", street_number="5", role="ribolovac",
    )
    user.id = user_id
    return user


class FakeUsers:
    def __init__(self, *users):
        self.users = {user.id: user for user in users}
        self.commits = 0

    def get(self, user_id):
        return self.users.get(user_id)

    def find_by_email(self, email):
        return next((u for u in self.users.values() if u.email == email), None)

    def commit(self):
        self.commits += 1

    def rollback(self):
        pass


def errors_of(fn, data):
    with pytest.raises(ValidationError) as info:
        fn(data)
    return info.value.details


def test_partial_update_cleans_only_sent_fields():
    clean = clean_profile({"first_name": "  Milana ", "email": "Milana@Primer.RS", "role": "admin", "password": "x"})
    assert clean == {"first_name": "Milana", "email": "milana@primer.rs"}  # uloga i lozinka se ignorisu


def test_profile_errors():
    errors = errors_of(clean_profile, {
        "first_name": " ", "email": "nije-imejl", "birth_date": "2999-01-01",
        "gender": "x", "street_number": "1" * 17, "profile_image_url": "https://drugi.sajt/slika.png",
    })
    assert set(errors) == {"first_name", "email", "birth_date", "gender", "street_number", "profile_image_url"}


def test_profile_image_can_be_set_or_removed():
    assert clean_profile({"profile_image_url": "/api/uploads/abc.png"}) == {"profile_image_url": "/api/uploads/abc.png"}
    assert clean_profile({"profile_image_url": None}) == {"profile_image_url": None}


def test_empty_update_is_rejected():
    with pytest.raises(ValidationError):
        clean_profile({"role": "admin"})


def test_password_rules():
    assert set(errors_of(clean_password_change, {})) == {"current_password", "new_password"}
    assert "new_password" in errors_of(clean_password_change, {"current_password": "Stara123!", "new_password": "kratka"})
    assert "new_password" in errors_of(clean_password_change, {"current_password": "Stara123!", "new_password": "Stara123!"})


def test_update_profile_saves_changes():
    users = FakeUsers(make_user(1, "ana@primer.rs"))
    result = ProfileService(users).update_profile(1, {"street": "Nova", "birth_date": "1999-05-17"})
    assert result["street"] == "Nova" and result["birth_date"] == "1999-05-17"
    assert users.commits == 1


def test_update_profile_rejects_taken_email():
    users = FakeUsers(make_user(1, "ana@primer.rs"), make_user(2, "pera@primer.rs"))
    with pytest.raises(ConflictError):
        ProfileService(users).update_profile(1, {"email": "PERA@primer.rs"})
    assert users.commits == 0


def test_change_password():
    users = FakeUsers(make_user(1, "ana@primer.rs"))
    service = ProfileService(users)
    with pytest.raises(ValidationError) as info:
        service.change_password(1, {"current_password": "pogresna", "new_password": "Nova12345"})
    assert "current_password" in info.value.details
    service.change_password(1, {"current_password": "Stara123!", "new_password": "Nova12345"})
    assert check_password_hash(users.get(1).password_hash, "Nova12345")


def test_missing_user_is_404():
    with pytest.raises(NotFoundError):
        ProfileService(FakeUsers()).get_profile(99)