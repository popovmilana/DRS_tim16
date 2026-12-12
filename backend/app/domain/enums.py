from enum import Enum


class Role(str, Enum):
    RIBOLOVAC = "ribolovac"
    AUTOR = "autor"
    ADMIN = "admin"


class Gender(str, Enum):
    MUSKI = "muski"
    ZENSKI = "zenski"
    DRUGO = "drugo"


class Difficulty(str, Enum):
    POCETNIK = "pocetnik"
    SREDNJI = "srednji"
    NAPREDNI = "napredni"


class RequestStatus(str, Enum):
    NA_CEKANJU = "na_cekanju"
    ODOBREN = "odobren"
    ODBIJEN = "odbijen"


def values(enum_cls):
    """Lista vrednosti za db.Enum i validaciju: values(Role) -> ['ribolovac', ...]"""
    return [item.value for item in enum_cls]