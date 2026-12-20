"""Zajednicki servis za upload slika (Celina 4).

Koriste ga profil, lokacija, ulov i komentar: klijent prvo posalje sliku na POST /api/uploads,
dobije {"url": "/api/uploads/<ime>"} i taj url upise u image_url / profile_image_url.
"""
from typing import Any, Dict, Optional

from ...domain.errors import ValidationError
from ...domain.image_validators import validate_image
from ...infrastructure.storage.local_storage import LocalImageStorage


class UploadService:
    def __init__(self, storage: LocalImageStorage):
        self.storage = storage

    def upload_image(self, file: Optional[Any]) -> Dict[str, str]:
        if file is None:
            raise ValidationError("Izaberi sliku.", {"file": "Obavezno polje."})
        data = file.read()
        extension = validate_image(data)
        name = self.storage.save(data, extension)
        return {"url": f"/api/uploads/{name}"}