"""Pravila za slike (cist Python): koji formati su dozvoljeni i koliko slika sme da bude velika.

Format se odredjuje po prvim bajtovima fajla, ne po imenu ili po onome sto kaze pregledac,
jer se ime fajla lako promeni.
"""
from typing import Optional

from .errors import ValidationError

MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB, isto kao MAX_CONTENT_LENGTH u config.py
ALLOWED = "JPG, PNG ili WEBP"


def detect_image_type(data: bytes) -> Optional[str]:
    """Vrati 'jpg', 'png' ili 'webp' prema potpisu fajla, ili None."""
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def validate_image(data: bytes) -> str:
    """Proveri sliku i vrati njenu ekstenziju. Baca ValidationError sa greskom za polje 'file'."""
    if not data:
        raise ValidationError("Izaberi sliku.", {"file": "Obavezno polje."})
    if len(data) > MAX_IMAGE_BYTES:
        raise ValidationError("Slika je prevelika.", {"file": "Najviše 5 MB."})
    extension = detect_image_type(data)
    if extension is None:
        raise ValidationError("Neispravan format slike.", {"file": f"Dozvoljeno: {ALLOWED}."})
    return extension