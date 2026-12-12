from functools import wraps

from flask_jwt_extended import get_jwt, get_jwt_identity, verify_jwt_in_request

from ..domain.enums import Role
from ..domain.errors import ForbiddenError


def current_user_id() -> int:
    return int(get_jwt_identity())


def current_role() -> str:
    return get_jwt().get("role")


def role_required(*roles: Role):
    allowed = {role.value for role in roles}

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            if allowed and current_role() not in allowed:
                raise ForbiddenError("Nemas dozvolu za ovu akciju.")
            return fn(*args, **kwargs)

        return wrapper

    return decorator