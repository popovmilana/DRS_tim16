"""Celina 2 - Korisnici i administracija

TODO:
  get_profile, update_profile, set_profile_image
  request_author_role (+ WebSocket obavestenje adminima: socketio.emit(..., to='admins'))
  list_users, delete_user, approve_request, reject_request(reason) + imejl u zasebnom procesu (workers.submit)
  author_profile(user_id)
"""
from ...domain.enums import Role, RequestStatus
from ...domain.errors import (
    NotFoundError,
    ForbiddenError,
    ConflictError,
)
from ...infrastructure.db.models.user import AuthorRequest
from ...infrastructure.db.repositories.user_repository import (
    UserRepository,
    AuthorRequestRepository,
)


users = UserRepository()
author_requests = AuthorRequestRepository()


def request_author_role(user_id: int) -> dict:
    try:
        user = users.get_for_update(user_id)

        if user is None:
            raise NotFoundError("Korisnik ne postoji.")

        if user.role != Role.RIBOLOVAC.value:
            raise ForbiddenError(
                "Samo ribolovac moze podneti zahtev za ulogu autora."
            )

        if author_requests.get_pending_for_user(user_id):
            raise ConflictError(
                "Vec imate zahtev koji je na cekanju."
            )

        author_request = AuthorRequest(
            user_id=user_id,
            status=RequestStatus.NA_CEKANJU.value,
        )

        author_requests.add(author_request)
        result = author_request.to_dict()
        author_requests.commit()

        return result

    except Exception:
        author_requests.rollback()
        raise


def get_my_author_request(user_id: int):
    user = users.get(user_id)

    if user is None:
        raise NotFoundError("Korisnik ne postoji.")

    author_request = author_requests.get_latest_for_user(user_id)

    return author_request.to_dict() if author_request else None