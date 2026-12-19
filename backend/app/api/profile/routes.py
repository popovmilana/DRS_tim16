"""Celina 4 – sopstveni profil prijavljenog korisnika. Logika je u application/profile/service.py."""
from flask import Blueprint, jsonify, request

from ...application.profile.service import ProfileService
from ..security import current_user_id, role_required

bp = Blueprint("profile", __name__)


@bp.get("")
@role_required()
def get_profile():
    return jsonify(ProfileService().get_profile(current_user_id()))


@bp.patch("")
@role_required()
def update_profile():
    return jsonify(ProfileService().update_profile(current_user_id(), request.get_json(silent=True)))


@bp.put("/password")
@role_required()
def change_password():
    ProfileService().change_password(current_user_id(), request.get_json(silent=True))
    return jsonify({"message": "Lozinka je promenjena."})