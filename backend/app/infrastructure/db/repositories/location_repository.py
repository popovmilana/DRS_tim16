from typing import List

from ....extensions import db
from ..models import Location
from .base import BaseRepository


class LocationRepository(BaseRepository[Location]):
    model = Location

    def list_newest(self) -> List[Location]:
        query = db.select(Location).order_by(Location.created_at.desc())
        return list(db.session.scalars(query))