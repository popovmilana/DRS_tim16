"""Rute za celinu: catches. Logika ide u application/catches/service.py."""
from flask import Blueprint, jsonify, request

from ...application.catches.service import CatchService
from ..security import current_user_id, role_required

bp = Blueprint("catches", __name__)


@bp.get("/ping")
def ping():
    return jsonify({"blueprint": "catches", "status": "ok"})


@bp.get("/mine")
@role_required()
def list_mine():
    return jsonify(CatchService().list_mine(current_user_id()))


@bp.get("/location/<int:location_id>")
def list_for_location(location_id):
    return jsonify(CatchService().list_for_location(location_id))


@bp.post("")
@role_required()
def create_catch():
    data = request.get_json(silent=True)
    return jsonify(CatchService().create(current_user_id(), data)), 201


@bp.put("/<int:catch_id>")
@role_required()
def update_catch(catch_id):
    data = request.get_json(silent=True)
    return jsonify(CatchService().update(current_user_id(), catch_id, data))


@bp.delete("/<int:catch_id>")
@role_required()
def delete_catch(catch_id):
    CatchService().delete(current_user_id(), catch_id)
    return "", 204