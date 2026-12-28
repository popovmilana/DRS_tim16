from typing import Optional

from ...domain.errors import NotFoundError
from ...infrastructure.db.repositories.author_repository import (
    AuthorRepository,
)
from ...infrastructure.db.repositories.location_repository import (
    FavoriteRepository,
)
from ...infrastructure.cache.listings_cache import get_or_set
from ...infrastructure.cache.redis_client import KEYS

authors = AuthorRepository()
favorites = FavoriteRepository()


def get_author_profile(
    author_id: int,
    viewer_id: Optional[int] = None,
) -> dict:

    author = authors.get_author(author_id)

    if author is None:
        raise NotFoundError("Autor ne postoji.")

    average, rating_count = authors.rating_summary(author_id)

    record = authors.largest_catch(author_id)

    favorite_ids = (
        favorites.location_ids_for_user(viewer_id)
        if viewer_id is not None
        else set()
    )

    author_summary = {
        "id": author.id,
        "first_name": author.first_name,
        "last_name": author.last_name,
    }

    locations = []

    for location, location_average, count in (
        authors.locations_with_ratings(author_id)
    ):
        item = location.to_dict()

        item["author"] = author_summary

        item["rating"] = {
            "average": (
                round(float(location_average), 2)
                if location_average is not None
                else None
            ),
            "count": int(count or 0),
        }

        item["is_favorite"] = location.id in favorite_ids

        locations.append(item)

    largest_catch = None

    if record is not None:
        largest_catch = {
            "species": record.species,
            "weight_kg": float(record.weight_kg),
            "length_cm": float(record.length_cm),
            "location_id": record.location_id,
        }

    return {
        **author_summary,
        "profile_image_url": author.profile_image_url,
        "joined_at": (
            author.created_at.isoformat()
            if author.created_at
            else None
        ),
        "location_count": len(locations),
        "average_rating": average,
        "rating_count": rating_count,
        "largest_catch": largest_catch,
        "locations": locations,
    }

def compute_top_authors() -> list:
    result = []

    for author, location_count, average, rating_count in (
        authors.top_authors(limit=5)
    ):
        result.append({
            "id": author.id,
            "first_name": author.first_name,
            "last_name": author.last_name,
            "profile_image_url": author.profile_image_url,
            "location_count": int(location_count),
            "average_rating": round(float(average), 2),
            "rating_count": int(rating_count),
        })

    return result


def get_top_authors() -> list:
    return get_or_set(
        KEYS.TOP_AUTHORS,
        compute_top_authors,
    )