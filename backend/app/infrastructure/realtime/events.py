from threading import RLock
from time import time

from flask import current_app, request
from flask_jwt_extended import decode_token
from flask_socketio import join_room

from ...extensions import socketio
from ...domain.enums import Role
from ..cache.redis_client import KEYS, get_redis
from ..db.repositories.user_repository import UserRepository


users = UserRepository()
lock = RLock()


def handle_connect(auth=None):
    if not isinstance(auth, dict):
        return False

    token = auth.get("token")

    if not isinstance(token, str) or not token:
        return False

    try:
        payload = decode_token(token)

        if payload.get("type") != "access":
            return False

        user_id = int(payload["sub"])
        jti = payload["jti"]

        if get_redis().exists(KEYS.JWT_BLOCKLIST.format(jti=jti)):
            return False

        user = users.get(user_id)

        if user is None or user.role != payload.get("role"):
            return False

        join_room(f"user:{user_id}")

        if user.role == Role.ADMIN.value:
            join_room("admins")

            with lock:
                current_app.extensions["admin_socket_sessions"][
                    request.sid
                ] = (user_id, jti, payload["exp"])

        return True

    except Exception:
        return False


def handle_disconnect(reason=None):
    with lock:
        current_app.extensions["admin_socket_sessions"].pop(
            request.sid, None
        )


def register_realtime_handlers(app):
    app.extensions["admin_socket_sessions"] = {}

    socketio.on_event("connect", handle_connect)
    socketio.on_event("disconnect", handle_disconnect)


def notify_author_request(data):
    sessions = current_app.extensions.get(
        "admin_socket_sessions", {}
    )

    with lock:
        connections = list(sessions.items())

    for sid, (user_id, jti, expires_at) in connections:
        user = users.get(user_id)

        revoked = get_redis().exists(
            KEYS.JWT_BLOCKLIST.format(jti=jti)
        )

        if (
            time() >= expires_at
            or revoked
            or user is None
            or user.role != Role.ADMIN.value
        ):
            socketio.server.disconnect(sid, namespace="/")
            continue

        socketio.emit(
            "author_request:new",
            data,
            to=sid,
        )

def notify_new_catch(follower_ids, data):
    """Celina 1: obavestenje pratiocima lokacije o novom ulovu."""
    for follower_id in follower_ids:
        socketio.emit("catch:new", data, to=f"user:{follower_id}")