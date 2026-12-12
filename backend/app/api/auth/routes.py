"""Rute za celinu: auth. Logika ide u application/auth/service.py."""
from flask import Blueprint, jsonify

bp = Blueprint("auth", __name__)


@bp.get("/ping")
def ping():
    return jsonify({"blueprint": "auth", "status": "ok"})
