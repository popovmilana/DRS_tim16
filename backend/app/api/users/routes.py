"""Rute za celinu: users."""
from flask import Blueprint, jsonify

from ...application.users import service
from ...domain.enums import Role
from ..security import role_required, current_user_id


bp = Blueprint("users", __name__)


@bp.get("/ping")
def ping():
    return jsonify({"blueprint": "users", "status": "ok"})


@bp.post("/author-requests")
@role_required(Role.RIBOLOVAC)
def request_author_role():
    result = service.request_author_role(current_user_id())
    return jsonify(result), 201


@bp.get("/author-requests/me")
@role_required(Role.RIBOLOVAC, Role.AUTOR)
def get_my_author_request():
    result = service.get_my_author_request(current_user_id())
    return jsonify(result), 200