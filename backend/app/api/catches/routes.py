"""Rute za celinu: catches. Logika ide u application/catches/service.py."""
from flask import Blueprint, jsonify

bp = Blueprint("catches", __name__)


@bp.get("/ping")
def ping():
    return jsonify({"blueprint": "catches", "status": "ok"})
