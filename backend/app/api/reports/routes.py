"""Rute za celinu 2 - izvestaji."""

from io import BytesIO

from flask import Blueprint, jsonify, send_file

from ...application.reports import service
from ...domain.enums import Role
from ..security import role_required


bp = Blueprint("reports", __name__)


@bp.get("/ping")
def ping():
    return jsonify({
        "blueprint": "reports",
        "status": "ok",
    })


@bp.get("/pdf")
@role_required(Role.ADMIN)
def download_report():
    pdf = service.generate_pdf()

    return send_file(
        BytesIO(pdf),
        mimetype="application/pdf",
        as_attachment=True,
        download_name="izvestaj-ribolov.pdf",
    )