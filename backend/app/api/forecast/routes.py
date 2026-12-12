"""Rute za celinu: forecast. Logika ide u application/forecast/service.py."""
from flask import Blueprint, jsonify

bp = Blueprint("forecast", __name__)


@bp.get("/ping")
def ping():
    return jsonify({"blueprint": "forecast", "status": "ok"})
