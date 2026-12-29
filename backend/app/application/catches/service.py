"""Celina 1 - Dnevnik ulova."""
from typing import Any, Dict, List

from ...domain.catch_validators import clean_catch
from ...domain.errors import ForbiddenError, NotFoundError
from ...infrastructure.db.models import Catch
from ...infrastructure.db.repositories.catch_repository import CatchRepository
from ...infrastructure.db.repositories.location_repository import LocationRepository
from ...infrastructure.realtime.events import notify_new_catch


class CatchService:
    def __init__(self, catches: CatchRepository = None, locations: LocationRepository = None):
        self.catches = catches or CatchRepository()
        self.locations = locations or LocationRepository()

    def list_mine(self, user_id: int) -> List[Dict[str, Any]]:
        return [self._to_dict(item) for item in self.catches.list_for_user(user_id)]

    def list_for_location(self, location_id: int) -> Dict[str, Any]:
        self._check_location(location_id)
        record = self.catches.record_for_location(location_id)
        return {
            "catches": [self._to_dict(item) for item in self.catches.list_for_location(location_id)],
            "record": self._to_dict(record) if record else None,
        }

    def create(self, user_id: int, data: Any) -> Dict[str, Any]:
        clean = clean_catch(data)
        self._check_location(clean["location_id"])
        item = Catch(user_id=user_id, **clean)
        self.catches.add(item)
        self.catches.commit()
        result = self._to_dict(item)
        followers = [
            follower_id for follower_id in self.catches.follower_ids(item.location_id) if follower_id != user_id
        ]
        notify_new_catch(followers, result)
        return result

    def update(self, user_id: int, catch_id: int, data: Any) -> Dict[str, Any]:
        item = self._get_owned(user_id, catch_id)
        clean = clean_catch(data)
        self._check_location(clean["location_id"])
        for field, value in clean.items():
            setattr(item, field, value)
        self.catches.commit()
        return self._to_dict(item)

    def delete(self, user_id: int, catch_id: int) -> None:
        item = self._get_owned(user_id, catch_id)
        self.catches.delete(item)
        self.catches.commit()

    def _check_location(self, location_id: int) -> None:
        if self.locations.get(location_id) is None:
            raise NotFoundError("Lokacija ne postoji.")

    def _get_owned(self, user_id: int, catch_id: int) -> Catch:
        item = self.catches.get(catch_id)
        if item is None:
            raise NotFoundError("Ulov ne postoji.")
        if item.user_id != user_id:
            raise ForbiddenError("Možeš menjati samo svoje ulove.")
        return item

    @staticmethod
    def _to_dict(item: Catch) -> Dict[str, Any]:
        return {
            **item.to_dict(),
            "location_name": item.location.name,
            "user": {
                "id": item.user.id,
                "first_name": item.user.first_name,
                "last_name": item.user.last_name,
            },
        }