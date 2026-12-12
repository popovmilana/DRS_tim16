from app.domain.validators import require_fields, validate_email


def test_valid_email_has_no_errors():
    assert validate_email("ana@ribolov.rs") == {}


def test_invalid_email_is_rejected():
    assert validate_email("ana@") == {"email": "Neispravan imejl."}
    assert validate_email(None) == {"email": "Neispravan imejl."}


def test_missing_and_blank_fields_are_reported():
    assert require_fields({"name": "  ", "email": "x"}, "name", "email", "street") == {
        "name": "Obavezno polje.",
        "street": "Obavezno polje.",
    }