from flask import Blueprint, current_app, jsonify, send_from_directory

from ..extensions import db
from ..infrastructure.cache.redis_client import get_redis

bp = Blueprint("system", __name__)


@bp.get("/health")
def health():
    status = {"engine": "ok"}
    try:
        get_redis().ping()
        status["redis"] = "ok"
    except Exception:
        status["redis"] = "nedostupan"
    try:
        db.session.execute(db.text("SELECT 1"))
        status["database"] = "ok"
    except Exception:
        status["database"] = "nedostupna"
    code = 200 if all(value == "ok" for value in status.values()) else 503
    return jsonify(status), code


@bp.get("/uploads/<path:filename>")
def uploaded_file(filename):
    return send_from_directory(current_app.config["UPLOAD_FOLDER"], filename)