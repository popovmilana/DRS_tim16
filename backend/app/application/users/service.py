"""Celina 2 - Korisnici i administracija.

KT1:
    Podnosenje i pregled zahteva za ulogu autora.
    Administratorski pregled i brisanje korisnika.
    Odobravanje i odbijanje zahteva.
    WebSocket obavestenja i imejlovi u zasebnom procesu.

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
from ...infrastructure.cache.listings_cache import invalidate_listings
from datetime import datetime
from ...domain.errors import ValidationError
import logging
from ...infrastructure.realtime.events import notify_author_request

from ...infrastructure.email.sender import queue_email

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

    except Exception:
        author_requests.rollback()
        raise

    try:
        notify_author_request(result)
    except Exception:
        logging.getLogger(__name__).exception(
            "WebSocket obavestenje nije poslato."
        )

    return result

def get_my_author_request(user_id: int):
    user = users.get(user_id)

    if user is None:
        raise NotFoundError("Korisnik ne postoji.")

    author_request = author_requests.get_latest_for_user(user_id)

    return author_request.to_dict() if author_request else None

def require_admin(admin_id: int):
    admin = users.get(admin_id)

    if admin is None or admin.role != Role.ADMIN.value:
        raise ForbiddenError("Samo administrator ima dozvolu.")


def list_users(admin_id: int) -> list:
    require_admin(admin_id)

    return [user.to_dict() for user in users.list()]


def list_author_requests(admin_id: int) -> list:
    require_admin(admin_id)

    return [
        item.to_dict()
        for item in author_requests.list_newest()
    ]


def decide_author_request(admin_id: int, request_id: int, data):
    try:
        require_admin(admin_id)

        if not isinstance(data, dict):
            raise ValidationError("Neispravno telo zahteva.")

        status = data.get("status")

        if status not in (
            RequestStatus.ODOBREN.value,
            RequestStatus.ODBIJEN.value,
        ):
            raise ValidationError(
                "Neispravan status.",
                {"status": "Dozvoljeno: odobren ili odbijen."},
            )

        reason = data.get("rejection_reason")

        if status == RequestStatus.ODBIJEN.value:
            if not isinstance(reason, str) or not reason.strip():
                raise ValidationError(
                    "Razlog odbijanja je obavezan.",
                    {"rejection_reason": "Unesite razlog."},
                )

            reason = reason.strip()

            if len(reason) > 1000:
                raise ValidationError(
                    "Razlog odbijanja je predugacak.",
                    {
                        "rejection_reason":
                            "Dozvoljeno je najvise 1000 karaktera."
                    },
                )
        else:
            reason = None
            
        existing = author_requests.get(request_id)

        if existing is None:
            raise NotFoundError("Zahtev ne postoji.")

        user = users.get_for_update(existing.user_id)
        author_request = author_requests.get_for_update(request_id)

        if user is None or author_request is None:
            raise NotFoundError("Korisnik ili zahtev ne postoji.")

        if author_request.status != RequestStatus.NA_CEKANJU.value:
            raise ConflictError("O zahtevu je vec odluceno.")

        if status == RequestStatus.ODOBREN.value:
            if user.role != Role.RIBOLOVAC.value:
                raise ConflictError("Korisnik vise nije ribolovac.")

            user.role = Role.AUTOR.value

        author_request.status = status
        author_request.rejection_reason = reason
        author_request.decided_at = datetime.utcnow()

        recipient = user.email
        result = author_request.to_dict()
        author_requests.commit()

    except Exception:
        author_requests.rollback()
        raise

    if status == RequestStatus.ODOBREN.value:
        subject = "Zahtev za ulogu autora je odobren"
        text = (
            "Postovani,\n\n"
            "Vas zahtev za ulogu autora je odobren. "
            "Sada mozete dodavati ribolovne lokacije.\n\n"
            "Srdacan pozdrav!"
        )

    else:
        subject = "Zahtev za ulogu autora je odbijen"
        text = (
            "Postovani,\n\n"
            "Vas zahtev za ulogu autora je odbijen.\n"
            f"Razlog odbijanja: {reason}\n\n"
            "Srdacan pozdrav!"
        )

    try:
        queue_email(recipient, subject, text)
    except Exception:
        logging.getLogger(__name__).exception(
            "Slanje obavestenja nije zakazano."
        )

    return result


def delete_user(admin_id: int, user_id: int):
    try:
        require_admin(admin_id)

        user = users.get_for_update(user_id)

        if user is None:
            raise NotFoundError("Korisnik ne postoji.")

        if user.role == Role.ADMIN.value:
            raise ForbiddenError(
                "Nije dozvoljeno brisanje administratorskog naloga."
            )

        users.delete(user)
        users.commit()

    except Exception:
        users.rollback()
        raise

    try:
        invalidate_listings()
    except Exception:
        logging.getLogger(__name__).exception(
            "Korisnik je obrisan, ali invalidacija kesa nije uspela."
        )