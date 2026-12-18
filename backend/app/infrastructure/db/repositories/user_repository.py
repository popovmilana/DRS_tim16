from typing import Optional

from ....extensions import db
from ....domain.enums import RequestStatus
from ..models.user import User, AuthorRequest
from .base import BaseRepository


class UserRepository(BaseRepository[User]):
    model = User

    def find_by_email(self, email: str) -> Optional[User]:
        query = db.select(User).where(User.email == email)
        return db.session.scalar(query)

    def get_for_update(self, user_id: int) -> Optional[User]:
        query = (
            db.select(User)
            .where(User.id == user_id)
            .with_for_update()
        )
        return db.session.scalars(query).first()


class AuthorRequestRepository(BaseRepository[AuthorRequest]):
    model = AuthorRequest

    def get_pending_for_user(self, user_id: int) -> Optional[AuthorRequest]:
        query = db.select(AuthorRequest).where(
            AuthorRequest.user_id == user_id,
            AuthorRequest.status == RequestStatus.NA_CEKANJU.value,
        )
        return db.session.scalars(query).first()

    def get_latest_for_user(self, user_id: int) -> Optional[AuthorRequest]:
        query = (
            db.select(AuthorRequest)
            .where(AuthorRequest.user_id == user_id)
            .order_by(
                AuthorRequest.created_at.desc(),
                AuthorRequest.id.desc(),
            )
            .limit(1)
        )
        return db.session.scalars(query).first()

    def list_newest(self):
        query = db.select(AuthorRequest).order_by(
            AuthorRequest.created_at.desc(),
            AuthorRequest.id.desc(),
        )
        return list(db.session.scalars(query))

    def get_for_update(self, request_id: int) -> Optional[AuthorRequest]:
        query = (
            db.select(AuthorRequest)
            .where(AuthorRequest.id == request_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        return db.session.scalars(query).first()