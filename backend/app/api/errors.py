from flask import Flask, jsonify
from werkzeug.exceptions import HTTPException

from ..domain.errors import DomainError

HTTP_MESSAGES = {
    400: "Neispravan zahtev.",
    401: "Potrebna je prijava.",
    403: "Nemas dozvolu za ovu akciju.",
    404: "Ne postoji.",
    405: "Metoda nije dozvoljena.",
    413: "Fajl je prevelik.",
}


def error_response(message, status, details=None):
    body = {"error": message}
    if details:
        body["details"] = details
    return jsonify(body), status


def register_error_handlers(app: Flask) -> None:
    @app.errorhandler(DomainError)
    def handle_domain_error(err: DomainError):
        return error_response(err.message, err.status, err.details)

    @app.errorhandler(HTTPException)
    def handle_http_error(err: HTTPException):
        return error_response(HTTP_MESSAGES.get(err.code, err.name), err.code)

    @app.errorhandler(Exception)
    def handle_unexpected(err: Exception):
        app.logger.exception(err)
        return error_response("Interna greska servera.", 500)