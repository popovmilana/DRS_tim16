"""Rute za celinu: users. Logika ide u application/users/service.py."""
from flask import Blueprint, jsonify

bp = Blueprint("users", __name__)


@bp.get("/ping")
def ping():
    return jsonify({"blueprint": "users", "status": "ok"})
