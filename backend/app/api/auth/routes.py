"""Rute za celinu: auth. Logika ide u application/auth/service.py."""
from flask import Blueprint, jsonify, request

from ...application.auth.service import AuthService

bp = Blueprint("auth", __name__)


@bp.get("/ping")
def ping():
    return jsonify({"blueprint": "auth", "status": "ok"})


@bp.post("/register")
def register():
    data = request.get_json(silent=True)
    return jsonify(AuthService().register(data)), 201


@bp.post("/login")
def login():
    data = request.get_json(silent=True)
    return jsonify(AuthService().login(data))
