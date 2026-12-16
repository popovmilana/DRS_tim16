from ....domain.enums import Difficulty, values
from ....extensions import db
from .mixins import TimestampMixin, utcnow


class Location(TimestampMixin, db.Model):
    """Ribolovna lokacija (Celina 3)."""

    __tablename__ = "locations"

    id = db.Column(db.Integer, primary_key=True)
    author_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name = db.Column(db.String(128), nullable=False)
    latitude = db.Column(db.Float, nullable=False)  # -90 .. 90
    longitude = db.Column(db.Float, nullable=False)  # -180 .. 180
    water_type = db.Column(db.String(32), nullable=False)  # reka, jezero, kanal, more...
    target_fish = db.Column(db.JSON, nullable=False, default=list)  # ["som", "smudj"]
    season = db.Column(db.String(64))
    time_of_day = db.Column(db.String(64))
    trip_duration = db.Column(db.String(64))
    difficulty = db.Column(db.Enum(*values(Difficulty), name="difficulty"), nullable=False)
    recommended_anglers = db.Column(db.Integer)
    equipment = db.Column(db.Text)  # oprema i mamci
    technique = db.Column(db.Text)  # koraci / tehnika ribolova
    image_url = db.Column(db.String(512))

    # Dodatne oznake
    night_fishing = db.Column(db.Boolean, nullable=False, default=False)
    is_free = db.Column(db.Boolean, nullable=False, default=False)
    kid_friendly = db.Column(db.Boolean, nullable=False, default=False)
    permit_required = db.Column(db.Boolean, nullable=False, default=False)

    author = db.relationship("User", back_populates="locations")
    ratings = db.relationship("Rating", back_populates="location", cascade="all, delete-orphan")
    favorites = db.relationship("Favorite", back_populates="location", cascade="all, delete-orphan")
    followers = db.relationship("Follow", back_populates="location", cascade="all, delete-orphan")
    comments = db.relationship("Comment", back_populates="location", cascade="all, delete-orphan")
    catches = db.relationship("Catch", back_populates="location", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "author_id": self.author_id,
            "name": self.name,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "water_type": self.water_type,
            "target_fish": self.target_fish or [],
            "season": self.season,
            "time_of_day": self.time_of_day,
            "trip_duration": self.trip_duration,
            "difficulty": self.difficulty,
            "recommended_anglers": self.recommended_anglers,
            "equipment": self.equipment,
            "technique": self.technique,
            "image_url": self.image_url,
            "tags": {
                "night_fishing": self.night_fishing,
                "is_free": self.is_free,
                "kid_friendly": self.kid_friendly,
                "permit_required": self.permit_required,
            },
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Rating(db.Model):
    __tablename__ = "ratings"
    __table_args__ = (db.UniqueConstraint("user_id", "location_id", name="uq_rating_user_location"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    location_id = db.Column(
        db.Integer, db.ForeignKey("locations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    value = db.Column(db.SmallInteger, nullable=False)  # 1..5
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    location = db.relationship("Location", back_populates="ratings")


class Favorite(db.Model):
    __tablename__ = "favorites"
    __table_args__ = (db.UniqueConstraint("user_id", "location_id", name="uq_favorite_user_location"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    location_id = db.Column(
        db.Integer, db.ForeignKey("locations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    location = db.relationship("Location", back_populates="favorites")


class Follow(db.Model):
    """Pracenje lokacije: pratioci dobijaju WebSocket obavestenje o novom ulovu."""

    __tablename__ = "follows"
    __table_args__ = (db.UniqueConstraint("user_id", "location_id", name="uq_follow_user_location"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    location_id = db.Column(
        db.Integer, db.ForeignKey("locations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    location = db.relationship("Location", back_populates="followers")


class Comment(db.Model):
    __tablename__ = "comments"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    location_id = db.Column(
        db.Integer, db.ForeignKey("locations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title = db.Column(db.String(128), nullable=False)
    text = db.Column(db.Text, nullable=False)
    image_url = db.Column(db.String(512))
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    location = db.relationship("Location", back_populates="comments")
    user = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "location_id": self.location_id,
            "title": self.title,
            "text": self.text,
            "image_url": self.image_url,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "user": {
                "id": self.user.id,
                "first_name": self.user.first_name,
                "last_name": self.user.last_name,
            }
            if self.user
            else None,
        }