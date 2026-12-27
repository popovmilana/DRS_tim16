"""Celina 1 - kes popularnih lokacija i top autora."""
import json
from typing import Any, Callable

from .redis_client import KEYS, get_redis

CACHE_TTL_SECONDS = 5 * 60  # 5 minuta


def get_or_set(key: str, load: Callable[[], Any]) -> Any:
    cache = get_redis()
    cached = cache.get(key)
    if cached is not None:
        return json.loads(cached)

    value = load()
    cache.set(key, json.dumps(value), ex=CACHE_TTL_SECONDS)
    return value


def invalidate_listings() -> None:
    get_redis().delete(KEYS.POPULAR_LOCATIONS, KEYS.TOP_AUTHORS)