"""Celina 1 - upit za popularne lokacije."""
from ....extensions import db
from ..models.location import Favorite, Location, Rating


def most_popular(limit: int):
    favorites = (
        db.select(Favorite.location_id, db.func.count(Favorite.id).label("total"))
        .group_by(Favorite.location_id)
        .subquery()
    )
    ratings = (
        db.select(Rating.location_id, db.func.avg(Rating.value).label("average"))
        .group_by(Rating.location_id)
        .subquery()
    )
    total = db.func.coalesce(favorites.c.total, 0)
    query = (
        db.select(Location, total, ratings.c.average)
        .outerjoin(favorites, favorites.c.location_id == Location.id)
        .outerjoin(ratings, ratings.c.location_id == Location.id)
        .order_by(total.desc(), db.func.coalesce(ratings.c.average, 0).desc(), Location.id)
        .limit(limit)
    )
    return db.session.execute(query).all()
    