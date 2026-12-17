from typing import Optional

from ....extensions import db
from ..models import User
from .base import BaseRepository


class UserRepository(BaseRepository[User]):
    model = User

    def find_by_email(self, email: str) -> Optional[User]:
        query = db.select(User).where(User.email == email)
        return db.session.scalar(query)