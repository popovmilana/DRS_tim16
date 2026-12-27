from app.infrastructure.cache import listings_cache
from app.infrastructure.cache.redis_client import KEYS


class FakeRedis:
    def __init__(self):
        self.data = {}

    def get(self, key):
        return self.data.get(key)

    def set(self, key, value, ex=None):
        self.data[key] = value

    def delete(self, *keys):
        for key in keys:
            self.data.pop(key, None)


def test_data_is_loaded_once_and_then_read_from_cache(monkeypatch):
    fake = FakeRedis()
    monkeypatch.setattr(listings_cache, "get_redis", lambda: fake)
    calls = []

    def load():
        calls.append(1)
        return [{"id": 1}]

    assert listings_cache.get_or_set(KEYS.TOP_AUTHORS, load) == [{"id": 1}]
    assert listings_cache.get_or_set(KEYS.TOP_AUTHORS, load) == [{"id": 1}]
    assert len(calls) == 1


def test_invalidate_removes_both_lists(monkeypatch):
    fake = FakeRedis()
    monkeypatch.setattr(listings_cache, "get_redis", lambda: fake)
    fake.set(KEYS.POPULAR_LOCATIONS, "[]")
    fake.set(KEYS.TOP_AUTHORS, "[]")

    listings_cache.invalidate_listings()

    assert fake.data == {}