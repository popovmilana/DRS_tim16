from ....extensions import db
from .mixins import TimestampMixin


class Catch(TimestampMixin, db.Model):
    """Zapis u dnevniku ulova (Celina 1)."""

    __tablename__ = "catches"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    location_id = db.Column(
        db.Integer, db.ForeignKey("locations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    species = db.Column(db.String(64), nullable=False, index=True)
    weight_kg = db.Column(db.Numeric(6, 3), nullable=False)
    length_cm = db.Column(db.Numeric(6, 1), nullable=False)
    caught_on = db.Column(db.Date, nullable=False)
    image_url = db.Column(db.String(512))

    user = db.relationship("User", back_populates="catches")
    location = db.relationship("Location", back_populates="catches")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "location_id": self.location_id,
            "species": self.species,
            "weight_kg": float(self.weight_kg),
            "length_cm": float(self.length_cm),
            "caught_on": self.caught_on.isoformat(),
            "image_url": self.image_url,
        }