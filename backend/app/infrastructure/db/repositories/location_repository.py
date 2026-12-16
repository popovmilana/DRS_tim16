"""Celina 3 – svi upiti u bazu za lokacije, ocene, omiljene i komentare.

Servis nikad ne pise db.select(...) sam, nego pozove metodu odavde.
"""
from typing import List, Optional, Tuple

from ....extensions import db
from ..models import Comment, Favorite, Location, Rating
from .base import BaseRepository


class LocationRepository(BaseRepository[Location]):
    model = Location

    def list_newest(self) -> List[Location]:
        query = db.select(Location).order_by(Location.created_at.desc())
        return list(db.session.scalars(query))


class RatingRepository(BaseRepository[Rating]):
    model = Rating

    def find(self, user_id: int, location_id: int) -> Optional[Rating]:
        query = db.select(Rating).filter_by(user_id=user_id, location_id=location_id)
        return db.session.scalar(query)

    def stats(self, location_id: int) -> Tuple[Optional[float], int]:
        """(prosecna ocena, broj ocena) za jednu lokaciju; prosek je None ako nema ocena."""
        query = db.select(db.func.avg(Rating.value), db.func.count(Rating.id)).filter_by(
            location_id=location_id
        )
        average, count = db.session.execute(query).one()
        return (round(float(average), 2) if average is not None else None), count


class FavoriteRepository(BaseRepository[Favorite]):
    model = Favorite

    def find(self, user_id: int, location_id: int) -> Optional[Favorite]:
        query = db.select(Favorite).filter_by(user_id=user_id, location_id=location_id)
        return db.session.scalar(query)

    def count(self, location_id: int) -> int:
        query = db.select(db.func.count(Favorite.id)).filter_by(location_id=location_id)
        return db.session.scalar(query)


class CommentRepository(BaseRepository[Comment]):
    model = Comment

    def list_for_location(self, location_id: int) -> List[Comment]:
        query = (
            db.select(Comment)
            .filter_by(location_id=location_id)
            .order_by(Comment.created_at.desc(), Comment.id.desc())
        )
        return list(db.session.scalars(query))
