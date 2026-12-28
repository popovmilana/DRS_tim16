from typing import Optional

from ....extensions import db
from ....domain.enums import Role
from ..models.user import User
from ..models.location import Location, Rating
from ..models.catch import Catch
from .base import BaseRepository


class AuthorRepository(BaseRepository[User]):
    model = User

    def get_author(self, author_id: int) -> Optional[User]:
        query = db.select(User).where(
            User.id == author_id,
            User.role == Role.AUTOR.value,
        )
        return db.session.scalar(query)

    def locations_with_ratings(self, author_id: int):
        ratings = (
            db.select(
                Rating.location_id.label("location_id"),
                db.func.avg(Rating.value).label("average"),
                db.func.count(Rating.id).label("count"),
            )
            .join(Location, Location.id == Rating.location_id)
            .where(Location.author_id == author_id)
            .group_by(Rating.location_id)
            .subquery()
        )

        query = (
            db.select(
                Location,
                ratings.c.average,
                ratings.c.count,
            )
            .outerjoin(
                ratings,
                ratings.c.location_id == Location.id,
            )
            .where(Location.author_id == author_id)
            .order_by(
                Location.created_at.desc(),
                Location.id.desc(),
            )
        )

        return list(db.session.execute(query))

    def rating_summary(self, author_id: int):
        query = (
            db.select(
                db.func.avg(Rating.value),
                db.func.count(Rating.id),
            )
            .join(Location, Location.id == Rating.location_id)
            .where(Location.author_id == author_id)
        )

        average, count = db.session.execute(query).one()

        return (
            round(float(average), 2)
            if average is not None
            else None,
            count,
        )

    def largest_catch(self, author_id: int) -> Optional[Catch]:
        query = (
            db.select(Catch)
            .join(Location, Location.id == Catch.location_id)
            .where(Location.author_id == author_id)
            .order_by(
                Catch.weight_kg.desc(),
                Catch.length_cm.desc(),
                Catch.id,
            )
            .limit(1)
        )

        return db.session.scalar(query)

    def top_authors(self, limit: int = 5):
        ratings = (
            db.select(
                Location.author_id.label("author_id"),
                db.func.avg(Rating.value).label("average"),
                db.func.count(Rating.id).label("rating_count"),
            )
            .join(
                Rating,
                Rating.location_id == Location.id,
            )
            .group_by(Location.author_id)
            .subquery()
        )

        locations = (
            db.select(
                Location.author_id.label("author_id"),
                db.func.count(Location.id).label("location_count"),
            )
            .group_by(Location.author_id)
            .subquery()
        )

        query = (
            db.select(
                User,
                locations.c.location_count,
                ratings.c.average,
                ratings.c.rating_count,
            )
            .join(
                ratings,
                ratings.c.author_id == User.id,
            )
            .join(
                locations,
                locations.c.author_id == User.id,
            )
            .where(User.role == Role.AUTOR.value)
            .order_by(
                ratings.c.average.desc(),
                ratings.c.rating_count.desc(),
                User.id.asc(),
            )
            .limit(limit)
        )

        return list(db.session.execute(query))