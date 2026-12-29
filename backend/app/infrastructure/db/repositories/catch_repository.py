from typing import List, Optional

from ....extensions import db
from ..models.catch import Catch
from ..models.location import Follow
from .base import BaseRepository


class CatchRepository(BaseRepository[Catch]):
    model = Catch

    def list_for_user(self, user_id: int) -> List[Catch]:
        query = (
            db.select(Catch)
            .where(Catch.user_id == user_id)
            .order_by(Catch.caught_on.desc(), Catch.id.desc())
        )
        return list(db.session.scalars(query))

    def list_for_location(self, location_id: int) -> List[Catch]:
        query = (
            db.select(Catch)
            .where(Catch.location_id == location_id)
            .order_by(Catch.caught_on.desc(), Catch.id.desc())
        )
        return list(db.session.scalars(query))

    def record_for_location(self, location_id: int) -> Optional[Catch]:
        query = (
            db.select(Catch)
            .where(Catch.location_id == location_id)
            .order_by(Catch.weight_kg.desc(), Catch.length_cm.desc(), Catch.id)
            .limit(1)
        )
        return db.session.scalar(query)
        
    def follower_ids(self, location_id: int) -> List[int]:
        query = db.select(Follow.user_id).where(Follow.location_id == location_id)
        return list(db.session.scalars(query))