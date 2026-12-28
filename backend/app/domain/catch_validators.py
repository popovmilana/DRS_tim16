"""Celina 1 - provera podataka za ulov."""
import math
from datetime import date
from typing import Any, Dict, Optional

from .errors import ValidationError
from .validators import require_fields


def _number(value: Any, minimum: float, maximum: float) -> Optional[float]:
    if isinstance(value, bool):
        return None
    try:
        number = float(value)
    except (TypeError, ValueError, OverflowError):
        return None
    if not math.isfinite(number) or not minimum <= number <= maximum:
        return None
    return number


def clean_catch(data: Any) -> Dict[str, Any]:
    if not isinstance(data, dict):
        raise ValidationError("Neispravan zahtev.")
    errors = require_fields(data, "location_id", "species", "weight_kg", "length_cm", "caught_on")

    location_id = data.get("location_id")
    if "location_id" not in errors and (type(location_id) is not int or location_id < 1):
        errors["location_id"] = "Neispravna lokacija."

    species = data.get("species")
    if "species" not in errors:
        if not isinstance(species, str):
            errors["species"] = "Mora biti tekst."
        elif len(species.strip()) > 64:
            errors["species"] = "Najviše 64 karaktera."
        else:
            species = species.strip().lower()

    weight = _number(data.get("weight_kg"), 0.001, 500)
    if "weight_kg" not in errors and weight is None:
        errors["weight_kg"] = "Težina mora biti od 0,001 do 500 kg."

    length = _number(data.get("length_cm"), 0.1, 500)
    if "length_cm" not in errors and length is None:
        errors["length_cm"] = "Dužina mora biti od 0,1 do 500 cm."

    caught_on = None
    if "caught_on" not in errors:
        try:
            caught_on = date.fromisoformat(data["caught_on"])
        except (TypeError, ValueError):
            errors["caught_on"] = "Neispravan datum."
        else:
            if caught_on.year < 1900 or caught_on > date.today():
                errors["caught_on"] = "Datum ne može biti u budućnosti."

    image_url = data.get("image_url") or None
    if image_url is not None and (not isinstance(image_url, str) or not image_url.startswith("/api/uploads/") or len(image_url) > 512):
        errors["image_url"] = "Neispravna slika."

    if errors:
        raise ValidationError("Proveri unete podatke.", errors)

    return {
        "location_id": location_id,
        "species": species,
        "weight_kg": round(weight, 3),
        "length_cm": round(length, 1),
        "caught_on": caught_on,
        "image_url": image_url,
    }