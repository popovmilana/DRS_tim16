"""Upload slika. Prikaz otpremljene slike je GET /api/uploads/<ime> u api/system.py."""
from flask import Blueprint, current_app, jsonify, request

from ...application.uploads.service import UploadService
from ...infrastructure.storage.local_storage import LocalImageStorage
from ..security import role_required

bp = Blueprint("uploads", __name__)


@bp.post("")
@role_required()
def upload_image():
    service = UploadService(LocalImageStorage(current_app.config["UPLOAD_FOLDER"]))
    return jsonify(service.upload_image(request.files.get("file"))), 201