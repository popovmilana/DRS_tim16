"""Celina 3 – Ribolovne lokacije

Tok svakog zahteva: ruta (api/locations) -> ovaj servis -> repozitorijumi.
Servis zna pravila ("samo autor menja svoju lokaciju", "autor ne ocenjuje svoju lokaciju"),
a o HTTP-u ne zna nista: kad nesto nije u redu, baci gresku iz domain/errors.py.
"""
from typing import Any, Dict, List, Optional

from ...domain.errors import ForbiddenError, NotFoundError
from ...domain.location_validators import clean_comment, clean_location, clean_rating
from ...infrastructure.db.models import Comment, Favorite, Location, Rating
from ...infrastructure.db.repositories.location_repository import (
    CommentRepository,
    FavoriteRepository,
    LocationRepository,
    RatingRepository,
)


class LocationService:
    def __init__(
        self,
        repository: LocationRepository = None,
        ratings: RatingRepository = None,
        favorites: FavoriteRepository = None,
        comments: CommentRepository = None,
    ):
        self.repository = repository or LocationRepository()
        self.ratings = ratings or RatingRepository()
        self.favorites = favorites or FavoriteRepository()
        self.comments = comments or CommentRepository()

    # ---------- Lokacije (CRUD) ----------

    def list_locations(self, user_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """Sve lokacije, najnovije prve, sa autorom i prosecnom ocenom za karticu u listi.
        Prijavljen korisnik dobija i is_favorite za svaku lokaciju."""
        stats = self.ratings.stats_by_location()
        favorite_ids = self.favorites.location_ids_for_user(user_id) if user_id else set()

        result = []
        for location in self.repository.list_newest():
            average, count = stats.get(location.id, (None, 0))
            item = location.to_dict()
            item["author"] = self._author(location)
            item["rating"] = {"average": average, "count": count}
            item["is_favorite"] = location.id in favorite_ids
            result.append(item)
        return result

    def get_location(self, location_id: int, user_id: Optional[int] = None) -> Dict[str, Any]:
        """Jedna lokacija + autor, ocene i omiljeni. user_id je None za neprijavljenog."""
        location = self._get_or_404(location_id)
        average, count = self.ratings.stats(location_id)
        my_rating = self.ratings.find(user_id, location_id) if user_id else None

        result = location.to_dict()
        result["author"] = self._author(location)
        result["rating"] = {
            "average": average,
            "count": count,
            "mine": my_rating.value if my_rating else None,
        }
        result["favorites_count"] = self.favorites.count(location_id)
        result["is_favorite"] = bool(user_id and self.favorites.find(user_id, location_id))
        return result

    def create_location(self, author_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
        fields = clean_location(data)
        location = Location(author_id=author_id, **fields)
        self.repository.add(location)
        self.repository.commit()
        return self.get_location(location.id, author_id)

    def update_location(self, user_id: int, location_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
        location = self._get_owned(user_id, location_id)
        fields = clean_location(data)
        for name, value in fields.items():
            setattr(location, name, value)
        self.repository.commit()
        return self.get_location(location.id, user_id)

    def delete_location(self, user_id: int, location_id: int) -> None:
        location = self._get_owned(user_id, location_id)
        # Ocene, omiljeni, pratioci, komentari i ulovi se brisu zajedno sa lokacijom (cascade u modelu)
        self.repository.delete(location)
        self.repository.commit()

    # ---------- Ocena 1-5 ----------

    def rate(self, user_id: int, location_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
        """Prva ocena se upisuje, svaka sledeca istog korisnika menja staru (jedna ocena po korisniku)."""
        value = clean_rating(data)
        location = self._get_or_404(location_id)
        if location.author_id == user_id:
            raise ForbiddenError("Ne možeš oceniti sopstvenu lokaciju.")

        rating = self.ratings.find(user_id, location_id)
        if rating:
            rating.value = value
        else:
            self.ratings.add(Rating(user_id=user_id, location_id=location_id, value=value))
        self.ratings.commit()

        average, count = self.ratings.stats(location_id)
        return {"average": average, "count": count, "mine": value}

    # ---------- Omiljene ----------

    def add_favorite(self, user_id: int, location_id: int) -> Dict[str, Any]:
        self._get_or_404(location_id)
        if not self.favorites.find(user_id, location_id):  # drugi klik ne pravi duplikat
            self.favorites.add(Favorite(user_id=user_id, location_id=location_id))
            self.favorites.commit()
        return self._favorite_state(user_id, location_id)

    def remove_favorite(self, user_id: int, location_id: int) -> Dict[str, Any]:
        self._get_or_404(location_id)
        favorite = self.favorites.find(user_id, location_id)
        if favorite:
            self.favorites.delete(favorite)
            self.favorites.commit()
        return self._favorite_state(user_id, location_id)

    # ---------- Komentari ----------

    def list_comments(self, location_id: int) -> List[Dict[str, Any]]:
        self._get_or_404(location_id)
        return [comment.to_dict() for comment in self.comments.list_for_location(location_id)]

    def add_comment(self, user_id: int, location_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
        fields = clean_comment(data)
        self._get_or_404(location_id)
        comment = Comment(user_id=user_id, location_id=location_id, **fields)
        self.comments.add(comment)
        self.comments.commit()
        # Posle KT1: ovde se preko worker-a (Celina 2) salje imejl autoru lokacije.
        return comment.to_dict()

    # ---------- Pomocne ----------

    @staticmethod
    def _author(location: Location) -> Dict[str, Any]:
        return {
            "id": location.author.id,
            "first_name": location.author.first_name,
            "last_name": location.author.last_name,
        }

    def _get_or_404(self, location_id: int) -> Location:
        location = self.repository.get(location_id)
        if location is None:
            raise NotFoundError("Lokacija ne postoji.")
        return location

    def _get_owned(self, user_id: int, location_id: int) -> Location:
        """Lokacija koju sme da menja/brise samo korisnik koji ju je objavio."""
        location = self._get_or_404(location_id)
        if location.author_id != user_id:
            raise ForbiddenError("Samo autor lokacije može da je izmeni ili obriše.")
        return location

    def _favorite_state(self, user_id: int, location_id: int) -> Dict[str, Any]:
        return {
            "is_favorite": self.favorites.find(user_id, location_id) is not None,
            "favorites_count": self.favorites.count(location_id),
        }
