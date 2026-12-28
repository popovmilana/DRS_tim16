"""Rute za celinu: users."""
from flask import Blueprint, jsonify, request

from ...application.users import service
from ...domain.enums import Role
from ..security import role_required, current_user_id

from flask_jwt_extended import (
    get_jwt_identity,
    verify_jwt_in_request,
)

from ...application.users import author_service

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

@bp.get("")
@role_required(Role.ADMIN)
def list_users():
    return jsonify(service.list_users(current_user_id()))


@bp.get("/author-requests")
@role_required(Role.ADMIN)
def list_author_requests():
    return jsonify(
        service.list_author_requests(current_user_id())
    )


@bp.patch("/author-requests/<int:request_id>")
@role_required(Role.ADMIN)
def decide_author_request(request_id):
    result = service.decide_author_request(
        current_user_id(),
        request_id,
        request.get_json(silent=True),
    )

    return jsonify(result), 200


@bp.delete("/<int:user_id>")
@role_required(Role.ADMIN)
def delete_user(user_id):
    service.delete_user(current_user_id(), user_id)
    return "", 204


@bp.get("/authors/<int:author_id>")
def get_author_profile(author_id: int):
    verify_jwt_in_request(optional=True)

    identity = get_jwt_identity()

    viewer_id = int(identity) if identity is not None else None

    result = author_service.get_author_profile(
        author_id,
        viewer_id,
    )

    return jsonify(result), 200

@bp.get("/authors/top")
def get_top_authors():
    return jsonify(author_service.get_top_authors()), 200