"""Pozadinski poslovi u zasebnim procesima (multiprocessing).

Pravila (inace posao pada):
  1. Funkcija mora biti definisana na nivou modula (ne lambda, ne ugnjezdena).
  2. Argumenti su obicni podaci (dict, str, int, list), ne SQLAlchemy objekti.
  3. Proces nema Flask kontekst: sve sto mu treba prosledi kao argument.

Ne ceka rezultat (npr. imejl):   submit(posalji_imejl, podesavanja, adresa, naslov, tekst)
Ceka rezultat (npr. ocena):      submit(izracunaj_ocenu, prognoza).result(timeout=10)
"""
import atexit
import logging
import multiprocessing
from concurrent.futures import Future, ProcessPoolExecutor
from typing import Optional

log = logging.getLogger(__name__)
_executor: Optional[ProcessPoolExecutor] = None


def init_workers(processes: int = 2) -> ProcessPoolExecutor:
    global _executor
    if _executor is None:
        # "spawn" radi isto na Windows-u, Linux-u i u Docker-u
        ctx = multiprocessing.get_context("spawn")
        _executor = ProcessPoolExecutor(max_workers=processes, mp_context=ctx)
        atexit.register(_executor.shutdown, wait=False)
    return _executor


def submit(fn, *args, **kwargs) -> Future:
    future = (_executor or init_workers()).submit(fn, *args, **kwargs)
    future.add_done_callback(_log_failure)
    return future


def _log_failure(future: Future) -> None:
    if future.exception() is not None:
        log.error("Pozadinski posao nije uspeo: %r", future.exception())