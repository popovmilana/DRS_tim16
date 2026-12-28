from ....extensions import db
from ..models.catch import Catch
from .base import BaseRepository


class ReportRepository(BaseRepository[Catch]):
    model = Catch

    def total_catches(self):
        query = db.select(db.func.count(Catch.id))
        return int(db.session.scalar(query) or 0)

    def most_caught_species(self):
        species = db.func.lower(db.func.trim(Catch.species))
        count = db.func.count(Catch.id)

        query = (
            db.select(species, count)
            .group_by(species)
            .order_by(count.desc(), species.asc())
            .limit(1)
        )

        row = db.session.execute(query).first()

        if row is None:
            return None

        return {
            "species": row[0],
            "count": int(row[1]),
        }
    