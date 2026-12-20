"""Cuvanje slika na disku Engine-a, u UPLOAD_FOLDER (u Docker-u je to volume 'uploads')."""
import os
import uuid


class LocalImageStorage:
    def __init__(self, folder: str):
        self.folder = folder

    def save(self, data: bytes, extension: str) -> str:
        """Sacuvaj sliku pod novim, nasumicnim imenom i vrati to ime."""
        os.makedirs(self.folder, exist_ok=True)
        name = f"{uuid.uuid4().hex}.{extension}"
        with open(os.path.join(self.folder, name), "wb") as file:
            file.write(data)
        return name