"""Pozadinski poslovi u zasebnim procesima, preko biblioteke multiprocessing (vezba 2).

Pravila (inace posao pada):
  1. Funkcija mora biti definisana na nivou modula (ne lambda, ne ugnjezdena).
  2. Argumenti su obicni podaci (dict, str, int, list), ne SQLAlchemy objekti.
  3. Proces nema Flask kontekst: sve sto mu treba prosledi kao argument.

Ne ceka rezultat (npr. imejl):   submit(posalji_imejl, podesavanja, adresa, naslov, tekst)
Ceka rezultat (npr. ocena):      submit(izracunaj_ocenu, prognoza).get(timeout=10)
"""
import atexit
import logging
import multiprocessing
from multiprocessing.pool import AsyncResult, Pool
from typing import Optional

log = logging.getLogger(__name__)
_pool: Optional[Pool] = None


def init_workers(processes: int = 2) -> Pool:
    global _pool
    if _pool is None:
        # "spawn" radi isto na Windows-u, Linux-u i u Docker-u
        ctx = multiprocessing.get_context("spawn")
        _pool = ctx.Pool(processes=processes)
        atexit.register(_shutdown)
    return _pool


def submit(fn, *args, **kwargs) -> AsyncResult:
    return (_pool or init_workers()).apply_async(fn, args, kwargs, error_callback=_log_failure)


def _log_failure(error: BaseException) -> None:
    log.error("Pozadinski posao nije uspeo: %r", error)


def _shutdown() -> None:
    # Novi poslovi se vise ne primaju; zapoceti (npr. imejl) se zavrsavaju pre gasenja.
    if _pool is not None:
        _pool.close()
        _pool.join()