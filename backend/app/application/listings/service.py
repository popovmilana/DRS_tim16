"""Celina 1 - popularne lokacije, sa kesom u Redis-u."""
from ...infrastructure.cache.listings_cache import get_or_set
from ...infrastructure.cache.redis_client import KEYS
from ...infrastructure.db.repositories.popular_repository import most_popular

LIMIT = 5


def _load_popular():
    return [
        {
            "id": location.id,
            "name": location.name,
            "water_type": location.water_type,
            "image_url": location.image_url,
            "favorites_count": int(favorites),
            "average_rating": round(float(average), 1) if average is not None else None,
        }
        for location, favorites, average in most_popular(LIMIT)
    ]


def popular_locations():
    return get_or_set(KEYS.POPULAR_LOCATIONS, _load_popular)