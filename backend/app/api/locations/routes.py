"""Rute za lokacije (Celina 3). Ruta samo procita zahtev, pozove servis i vrati JSON.

Zastita:
  @role_required(Role.AUTOR)  -> samo prijavljen autor (inace 401 / 403)
  @role_required()            -> bilo koji prijavljen korisnik
  bez dekoratora              -> javno
Greske (ValidationError, ForbiddenError, NotFoundError) pretvara u JSON api/errors.py.
"""
from typing import Optional

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from ...application.locations.service import LocationService
from ...application.listings.service import popular_locations
from ...domain.enums import Role
from ..security import current_user_id, role_required

bp = Blueprint("locations", __name__)


def _body():
    return request.get_json(silent=True) or {}


def _optional_user_id() -> Optional[int]:
    """Id prijavljenog korisnika ili None, za javne rute koje prijavljenom prikazuju vise."""
    verify_jwt_in_request(optional=True)
    identity = get_jwt_identity()
    return int(identity) if identity else None


@bp.get("/ping")
def ping():
    return jsonify({"blueprint": "locations", "status": "ok"})


# ---------- Lokacije ----------

@bp.get("")
def list_locations():
    return jsonify(LocationService().list_locations(_optional_user_id()))


@bp.get("/popular")
def popular():
    return jsonify(popular_locations())


@bp.get("/<int:location_id>")
def get_location(location_id):
    return jsonify(LocationService().get_location(location_id, _optional_user_id()))


@bp.post("")
@role_required(Role.AUTOR)
def create_location():
    return jsonify(LocationService().create_location(current_user_id(), _body())), 201


@bp.put("/<int:location_id>")
@role_required(Role.AUTOR)
def update_location(location_id):
    return jsonify(LocationService().update_location(current_user_id(), location_id, _body()))


@bp.delete("/<int:location_id>")
@role_required(Role.AUTOR)
def delete_location(location_id):
    LocationService().delete_location(current_user_id(), location_id)
    return "", 204


# ---------- Ocena i omiljene ----------

@bp.put("/<int:location_id>/rating")
@role_required()
def rate_location(location_id):
    return jsonify(LocationService().rate(current_user_id(), location_id, _body()))


@bp.post("/<int:location_id>/favorite")
@role_required()
def add_favorite(location_id):
    return jsonify(LocationService().add_favorite(current_user_id(), location_id))


@bp.delete("/<int:location_id>/favorite")
@role_required()
def remove_favorite(location_id):
    return jsonify(LocationService().remove_favorite(current_user_id(), location_id))


# ---------- Komentari ----------

@bp.get("/<int:location_id>/comments")
def list_comments(location_id):
    return jsonify(LocationService().list_comments(location_id))


@bp.post("/<int:location_id>/comments")
@role_required()
def add_comment(location_id):
    return jsonify(LocationService().add_comment(current_user_id(), location_id, _body())), 201
