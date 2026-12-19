"""Celina 3 – pravila za lokacije, ocene i komentare (cist Python, bez Flask-a i baze).

Svaka funkcija clean_* proveri ulazne podatke, skupi SVE greske po poljima i:
  - ako ima gresaka, baci ValidationError("...", {"polje": "opis"})  -> klijent dobije 400
  - ako je sve u redu, vrati "ociscen" recnik koji servis upisuje u model
"""
from typing import Any, Dict, List, Optional

from .enums import Difficulty, values
from .errors import ValidationError
from .validators import require_fields

# Polja za izbor na frontendu; tip vode moze biti i nesto sto nije na listi ("...").
WATER_TYPES = ["reka", "jezero", "kanal", "more", "sljuncara", "bara", "akumulacija"]
TAG_FIELDS = ["night_fishing", "is_free", "kid_friendly", "permit_required"]

# Najveca duzina = duzina kolone u modelu Location
TEXT_LIMITS = {
    "name": 128,
    "water_type": 32,
    "season": 64,
    "time_of_day": 64,
    "trip_duration": 64,
    "image_url": 512,
}


def _number(value: Any) -> Optional[float]:
    """Broj ili None. bool se ne racuna kao broj (u Python-u je True == 1)."""
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        try:
            return float(value.strip().replace(",", "."))
        except ValueError:
            return None
    return None


def _optional_text(value: Any) -> Optional[str]:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _fish_list(value: Any) -> List[str]:
    """Prihvata listu ["som", "smudj"] ili tekst "som, smudj"; vraca listu bez praznih i duplikata."""
    if isinstance(value, str):
        value = value.split(",")
    if not isinstance(value, list):
        return []
    result = []
    for item in value:
        name = str(item).strip().lower()
        if name and name not in result:
            result.append(name)
    return result


def clean_location(data: Any) -> Dict[str, Any]:
    if not isinstance(data, dict):
        raise ValidationError("Telo zahteva mora biti JSON objekat.")

    errors = require_fields(data, "name", "latitude", "longitude", "water_type", "difficulty")
    clean: Dict[str, Any] = {}

    # Tekstualna polja + najveca duzina
    for field, limit in TEXT_LIMITS.items():
        text = _optional_text(data.get(field))
        if text and len(text) > limit:
            errors[field] = f"Najvise {limit} karaktera."
        clean[field] = text
    clean["equipment"] = _optional_text(data.get("equipment"))
    clean["technique"] = _optional_text(data.get("technique"))
    if clean["water_type"]:
        clean["water_type"] = clean["water_type"].lower()

    # Koordinate: obavezne i u opsegu
    for field, limit in (("latitude", 90), ("longitude", 180)):
        if field in errors:
            continue
        number = _number(data.get(field))
        if number is None:
            errors[field] = "Mora biti broj."
        elif not -limit <= number <= limit:
            errors[field] = f"Mora biti izmedju -{limit} i {limit}."
        clean[field] = number

    # Ciljna riba: bar jedna vrsta
    clean["target_fish"] = _fish_list(data.get("target_fish"))
    if not clean["target_fish"]:
        errors["target_fish"] = "Unesi bar jednu vrstu ribe."

    # Tezina: samo vrednosti iz enum-a
    difficulty = data.get("difficulty")
    if "difficulty" not in errors and difficulty not in values(Difficulty):
        errors["difficulty"] = "Izaberi: " + ", ".join(values(Difficulty)) + "."
    clean["difficulty"] = difficulty

    # Preporuceni broj ribolovaca: opciono, ceo broj od 1 do 100
    anglers = data.get("recommended_anglers")
    if anglers in (None, ""):
        clean["recommended_anglers"] = None
    else:
        number = _number(anglers)
        if number is None or number != int(number) or not 1 <= number <= 100:
            errors["recommended_anglers"] = "Ceo broj od 1 do 100."
        else:
            clean["recommended_anglers"] = int(number)

    # Oznake: mogu doci kao {"tags": {...}} (isto kao to_dict) ili direktno u telu
    tags = data.get("tags") if isinstance(data.get("tags"), dict) else data
    for tag in TAG_FIELDS:
        clean[tag] = bool(tags.get(tag, False))

    if errors:
        raise ValidationError("Proveri unete podatke.", errors)
    return clean


def clean_rating(data: Any) -> int:
    value = data.get("value") if isinstance(data, dict) else None
    if isinstance(value, bool) or not isinstance(value, int) or not 1 <= value <= 5:
        raise ValidationError("Ocena mora biti ceo broj od 1 do 5.", {"value": "Od 1 do 5."})
    return value


def clean_comment(data: Any) -> Dict[str, Any]:
    if not isinstance(data, dict):
        raise ValidationError("Telo zahteva mora biti JSON objekat.")
    errors = require_fields(data, "title", "text")
    title = _optional_text(data.get("title"))
    text = _optional_text(data.get("text"))
    image_url = _optional_text(data.get("image_url"))
    if title and len(title) > 128:
        errors["title"] = "Najvise 128 karaktera."
    if text and len(text) > 2000:
        errors["text"] = "Najvise 2000 karaktera."
    if image_url and len(image_url) > 512:
        errors["image_url"] = "Najvise 512 karaktera."
    if errors:
        raise ValidationError("Proveri unete podatke.", errors)
    return {"title": title, "text": text, "image_url": image_url}
