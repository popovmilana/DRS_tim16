"""Iste poruke za token u celom API-ju. Proveru crne liste pri odjavi dodaje Celina 1
ovde, sa @jwt.token_in_blocklist_loader i kljucem KEYS.JWT_BLOCKLIST."""
from .errors import error_response
from ..infrastructure.cache.redis_client import KEYS, get_redis

def register_jwt_callbacks(jwt) -> None:
    @jwt.expired_token_loader
    def expired(_header, _payload):
        return error_response("Sesija je istekla, prijavi se ponovo.", 401)

    @jwt.invalid_token_loader
    def invalid(_reason):
        return error_response("Neispravan token.", 401)

    @jwt.unauthorized_loader
    def missing(_reason):
        return error_response("Potrebna je prijava.", 401)

    @jwt.revoked_token_loader
    def revoked(_header, _payload):
        return error_response("Odjavljen si, prijavi se ponovo.", 401)

    @jwt.token_in_blocklist_loader
    def is_revoked(_header, payload):
        return bool(get_redis().exists(KEYS.JWT_BLOCKLIST.format(jti=payload["jti"])))