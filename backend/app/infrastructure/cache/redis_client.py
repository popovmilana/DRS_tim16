"""Jedan Redis klijent za celu aplikaciju. Imena kljuceva su na jednom mestu (KEYS)."""
from typing import Optional

import redis

_client: Optional[redis.Redis] = None


def init_redis(url: str) -> None:
    global _client
    _client = redis.Redis.from_url(url, decode_responses=True)


def get_redis() -> redis.Redis:
    if _client is None:
        raise RuntimeError("Redis nije inicijalizovan (init_redis u create_app).")
    return _client


class KEYS:
    """Sablon imena kljuceva. Dodaj svoj kljuc ovde pre upotrebe."""

    JWT_BLOCKLIST = "auth:blocklist:{jti}"          # Celina 1, TTL = do isteka tokena
    LOGIN_FAILS = "auth:fails:{email}"              # Celina 1
    LOGIN_LOCK = "auth:lock:{email}"                # Celina 1, TTL 15 min
    POPULAR_LOCATIONS = "cache:locations:popular"   # Celina 1
    TOP_AUTHORS = "cache:authors:top"               # Celina 1
    WEATHER = "cache:weather:{location_id}"         # Celina 4
    WEATHER_BREAKER = "breaker:weather"             # Celina 4