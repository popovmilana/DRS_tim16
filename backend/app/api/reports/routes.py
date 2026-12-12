"""Rute za celinu: reports. Logika ide u application/reports/service.py."""
from flask import Blueprint, jsonify

bp = Blueprint("reports", __name__)


@bp.get("/ping")
def ping():
    return jsonify({"blueprint": "reports", "status": "ok"})
