"""Celina 4 – pravila za izmenu sopstvenog profila i promenu lozinke (cist Python).

Izmena profila je delimicna (PATCH): proveravaju se samo polja koja su poslata.
Uloga i lozinka se ovde nikad ne menjaju, cak i ako ih klijent posalje.
"""
from datetime import date
from typing import Any, Dict

from .enums import Gender, values
from .errors import ValidationError
from .validators import require_fields, validate_email

MIN_PASSWORD_LENGTH = 8
UPLOAD_PREFIX = "/api/uploads/"

# polje: najveca duzina (ista kao u tabeli users)
TEXT_FIELDS = {
    "first_name": 64,
    "last_name": 64,
    "email": 255,
    "country": 64,
    "street": 128,
    "street_number": 16,
}


def clean_profile(data: Any) -> Dict[str, Any]:
    if not isinstance(data, dict):
        raise ValidationError("Neispravan zahtev.")

    errors: Dict[str, str] = {}
    clean: Dict[str, Any] = {}

    for field, limit in TEXT_FIELDS.items():
        if field not in data:
            continue
        value = data[field]
        if not isinstance(value, str) or not value.strip():
            errors[field] = "Obavezno polje."
        elif len(value.strip()) > limit:
            errors[field] = f"Najviše {limit} znakova."
        else:
            clean[field] = value.strip()

    if "email" in clean:
        email_errors = validate_email(clean["email"])
        if email_errors:
            errors.update(email_errors)
            del clean["email"]
        else:
            clean["email"] = clean["email"].lower()

    if "birth_date" in data:
        try:
            birth_date = date.fromisoformat(data["birth_date"])
        except (TypeError, ValueError):
            errors["birth_date"] = "Neispravan datum (GGGG-MM-DD)."
        else:
            if birth_date.year < 1900 or birth_date >= date.today():
                errors["birth_date"] = "Neispravan datum rođenja."
            else:
                clean["birth_date"] = birth_date

    if "gender" in data:
        if data["gender"] not in values(Gender):
            errors["gender"] = "Neispravan pol."
        else:
            clean["gender"] = data["gender"]

    if "profile_image_url" in data:
        url = data["profile_image_url"]
        if url in (None, ""):
            clean["profile_image_url"] = None
        elif not isinstance(url, str) or not url.startswith(UPLOAD_PREFIX) or len(url) > 512:
            errors["profile_image_url"] = "Slika mora biti otpremljena preko POST /api/uploads."
        else:
            clean["profile_image_url"] = url

    if errors:
        raise ValidationError("Proveri unete podatke.", errors)
    if not clean:
        raise ValidationError("Nema podataka za izmenu.")
    return clean


def clean_password_change(data: Any) -> Dict[str, str]:
    if not isinstance(data, dict):
        raise ValidationError("Neispravan zahtev.")
    errors = require_fields(data, "current_password", "new_password")
    new_password = data.get("new_password")
    if "new_password" not in errors:
        if not isinstance(new_password, str) or len(new_password) < MIN_PASSWORD_LENGTH:
            errors["new_password"] = f"Lozinka mora imati bar {MIN_PASSWORD_LENGTH} znakova."
        elif new_password == data.get("current_password"):
            errors["new_password"] = "Nova lozinka mora biti drugačija od trenutne."
    if errors:
        raise ValidationError("Proveri unete podatke.", errors)
    return {"current_password": str(data["current_password"]), "new_password": new_password}