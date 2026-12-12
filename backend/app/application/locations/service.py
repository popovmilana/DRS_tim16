"""Celina 3 – Ribolovne lokacije

PRIMER OBRASCA iz temelja: ruta -> servis -> repozitorijum. Celina 3 nastavlja odavde.
"""
from typing import Any, Dict, List

from ...infrastructure.db.repositories.location_repository import LocationRepository


class LocationService:
    def __init__(self, repository: LocationRepository = None):
        self.repository = repository or LocationRepository()

    def list_locations(self) -> List[Dict[str, Any]]:
        return [location.to_dict() for location in self.repository.list_newest()]