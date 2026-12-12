"""Rute za lokacije. PRIMER OBRASCA: ruta samo poziva servis i vraca JSON."""
from flask import Blueprint, jsonify

from ...application.locations.service import LocationService

bp = Blueprint("locations", __name__)


@bp.get("/ping")
def ping():
    return jsonify({"blueprint": "locations", "status": "ok"})


@bp.get("")
def list_locations():
    return jsonify(LocationService().list_locations())