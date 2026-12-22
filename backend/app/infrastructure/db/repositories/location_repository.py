"""Celina 3 – svi upiti u bazu za lokacije, ocene, omiljene i komentare.

Servis nikad ne pise db.select(...) sam, nego pozove metodu odavde.
"""
from typing import Dict, List, Optional, Set, Tuple

from sqlalchemy.orm import selectinload

from ....extensions import db
from ..models import Comment, Favorite, Location, Rating
from .base import BaseRepository


class LocationRepository(BaseRepository[Location]):
    model = Location

    def list_newest(self) -> List[Location]:
        # Autori se ucitavaju jednim dodatnim upitom, a ne posebno za svaku lokaciju
        query = (
            db.select(Location)
            .options(selectinload(Location.author))
            .order_by(Location.created_at.desc())
        )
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

    def stats_by_location(self) -> Dict[int, Tuple[float, int]]:
        """{location_id: (prosek, broj ocena)} za sve ocenjene lokacije, jednim upitom."""
        query = db.select(
            Rating.location_id, db.func.avg(Rating.value), db.func.count(Rating.id)
        ).group_by(Rating.location_id)
        return {
            location_id: (round(float(average), 2), count)
            for location_id, average, count in db.session.execute(query)
        }


class FavoriteRepository(BaseRepository[Favorite]):
    model = Favorite

    def find(self, user_id: int, location_id: int) -> Optional[Favorite]:
        query = db.select(Favorite).filter_by(user_id=user_id, location_id=location_id)
        return db.session.scalar(query)

    def count(self, location_id: int) -> int:
        query = db.select(db.func.count(Favorite.id)).filter_by(location_id=location_id)
        return db.session.scalar(query)

    def location_ids_for_user(self, user_id: int) -> Set[int]:
        """Id-jevi lokacija koje je korisnik dodao u omiljene."""
        query = db.select(Favorite.location_id).filter_by(user_id=user_id)
        return set(db.session.scalars(query))


class CommentRepository(BaseRepository[Comment]):
    model = Comment

    def list_for_location(self, location_id: int) -> List[Comment]:
        query = (
            db.select(Comment)
            .filter_by(location_id=location_id)
            .order_by(Comment.created_at.desc(), Comment.id.desc())
        )
        return list(db.session.scalars(query))
