from app.application.auth.service import validate_registration

VALID = {
    "first_name": "Ana",
    "last_name": "Anic",
    "email": "ana@ribolov.rs",
    "password": "Test123!",
    "birth_date": "2000-01-15",
    "gender": "zenski",
    "country": "Srbija",
    "street": "Glavna",
    "street_number": "5",
}


def test_valid_registration_has_no_errors():
    assert validate_registration(VALID) == {}


def test_missing_fields_are_reported():
    errors = validate_registration({})
    assert set(errors) == set(VALID)


def test_short_password_future_date_and_bad_gender_are_rejected():
    data = {**VALID, "password": "abc", "birth_date": "2999-01-01", "gender": "x"}
    assert set(validate_registration(data)) == {"password", "birth_date", "gender"}