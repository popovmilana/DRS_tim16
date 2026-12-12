from ....domain.enums import Gender, RequestStatus, Role, values
from ....extensions import db
from .mixins import TimestampMixin, utcnow


class User(TimestampMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(64), nullable=False)
    last_name = db.Column(db.String(64), nullable=False)
    email = db.Column(db.String(255), nullable=False, unique=True, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    birth_date = db.Column(db.Date, nullable=False)
    gender = db.Column(db.Enum(*values(Gender), name="gender"), nullable=False)
    country = db.Column(db.String(64), nullable=False)
    street = db.Column(db.String(128), nullable=False)
    street_number = db.Column(db.String(16), nullable=False)
    role = db.Column(
        db.Enum(*values(Role), name="user_role"), nullable=False, default=Role.RIBOLOVAC.value
    )
    profile_image_url = db.Column(db.String(512))

    locations = db.relationship("Location", back_populates="author", cascade="all, delete-orphan")
    catches = db.relationship("Catch", back_populates="user", cascade="all, delete-orphan")
    author_requests = db.relationship(
        "AuthorRequest", back_populates="user", cascade="all, delete-orphan"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "email": self.email,
            "birth_date": self.birth_date.isoformat() if self.birth_date else None,
            "gender": self.gender,
            "country": self.country,
            "street": self.street,
            "street_number": self.street_number,
            "role": self.role,
            "profile_image_url": self.profile_image_url,
            "joined_at": self.created_at.isoformat() if self.created_at else None,
        }


class AuthorRequest(db.Model):
    """Zahtev ribolovca da postane autor."""

    __tablename__ = "author_requests"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    status = db.Column(
        db.Enum(*values(RequestStatus), name="request_status"),
        nullable=False,
        default=RequestStatus.NA_CEKANJU.value,
    )
    rejection_reason = db.Column(db.Text)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    decided_at = db.Column(db.DateTime)

    user = db.relationship("User", back_populates="author_requests")

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "status": self.status,
            "rejection_reason": self.rejection_reason,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "decided_at": self.decided_at.isoformat() if self.decided_at else None,
        }