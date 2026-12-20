"""Celina 1 - Autentifikacija

TODO:
  login(email, password) -> token, logout(jti, exp)
  Redis: 3 neuspesna pokusaja -> blokada 2 min; odjava -> crna lista do isteka tokena
  Token pravi sa: create_access_token(identity=str(user.id), additional_claims={'role': user.role})
"""

import time
from datetime import date
from typing import Any, Dict
from flask_jwt_extended import create_access_token
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from ...domain.enums import Gender, Role, values
from ...domain.errors import ConflictError, TooManyRequestsError, UnauthorizedError, ValidationError
from ...domain.validators import require_fields, validate_email
from ...infrastructure.cache.redis_client import KEYS, get_redis
from ...infrastructure.db.models import User
from ...infrastructure.db.repositories.user_repository import UserRepository

MIN_PASSWORD_LENGTH = 8
MAX_LOGIN_FAILS = 3
LOCK_SECONDS = 2 * 60  # 2 minuta izraženo u sekundama

# polje: najveca duzina (ista kao u tabeli users)
TEXT_FIELDS = {
    "first_name": 64,
    "last_name": 64,
    "email": 255,
    "country": 64,
    "street": 128,
    "street_number": 16,
}
REGISTER_FIELDS = (*TEXT_FIELDS, "password", "birth_date", "gender")


def validate_registration(data: Dict[str, Any]) -> Dict[str, str]:
    errors = require_fields(data, *REGISTER_FIELDS)

    for field, max_length in TEXT_FIELDS.items():
        if field in errors:
            continue
        if not isinstance(data[field], str):
            errors[field] = "Mora biti tekst."
        elif len(data[field].strip()) > max_length:
            errors[field] = f"Najvise {max_length} znakova."

    if "email" not in errors:
        errors.update(validate_email(data["email"]))

    if "password" not in errors:
        password = data["password"]
        if not isinstance(password, str) or len(password) < MIN_PASSWORD_LENGTH:
            errors["password"] = f"Lozinka mora imati bar {MIN_PASSWORD_LENGTH} znakova."

    if "birth_date" not in errors:
        try:
            birth_date = date.fromisoformat(data["birth_date"])
        except (TypeError, ValueError):
            errors["birth_date"] = "Neispravan datum (GGGG-MM-DD)."
        else:
            if birth_date.year < 1900 or birth_date >= date.today():
                errors["birth_date"] = "Neispravan datum rodjenja."

    if "gender" not in errors and data["gender"] not in values(Gender):
        errors["gender"] = "Neispravan pol."

    return errors


class AuthService:
    def __init__(self, repository: UserRepository = None):
        self.repository = repository or UserRepository()

    def register(self, data: Any) -> Dict[str, Any]:
        if not isinstance(data, dict):
            raise ValidationError("Neispravan zahtev.")
        errors = validate_registration(data)
        if errors:
            raise ValidationError("Proveri unete podatke.", errors)

        email = data["email"].strip().lower()
        taken = ConflictError("Nalog sa ovim imejlom vec postoji.", {"email": "Imejl je zauzet."})
        if self.repository.find_by_email(email):
            raise taken

        user = User(
            first_name=data["first_name"].strip(),
            last_name=data["last_name"].strip(),
            email=email,
            password_hash=generate_password_hash(data["password"]),
            birth_date=date.fromisoformat(data["birth_date"]),
            gender=data["gender"],
            country=data["country"].strip(),
            street=data["street"].strip(),
            street_number=data["street_number"].strip(),
            role=Role.RIBOLOVAC.value,
        )
        try:
            self.repository.add(user)
            self.repository.commit()
        except IntegrityError:  # dva zahteva sa istim imejlom u isto vreme
            self.repository.rollback()
            raise taken
        return user.to_dict()

    def login(self, data: Any) -> Dict[str, Any]:
        if not isinstance(data, dict):
            raise ValidationError("Neispravan zahtev.")
        errors = require_fields(data, "email", "password")
        if errors:
            raise ValidationError("Unesi imejl i lozinku.", errors)

        email = str(data["email"]).strip().lower()
        cache = get_redis()

        lock_key = KEYS.LOGIN_LOCK.format(email=email)
        if cache.exists(lock_key):
            minutes = max(1, (cache.ttl(lock_key) + 59) // 60)
            raise TooManyRequestsError(f"Nalog je privremeno blokiran. Pokusaj ponovo za {minutes} min.")

        user = self.repository.find_by_email(email)
        if user is None or not check_password_hash(user.password_hash, str(data["password"])):
            self._register_failure(email)
            raise UnauthorizedError("Pogresan imejl ili lozinka.")

        cache.delete(KEYS.LOGIN_FAILS.format(email=email))
        token = create_access_token(identity=str(user.id), additional_claims={"role": user.role})
        return {"token": token, "user": user.to_dict()}

    def _register_failure(self, email: str) -> None:
        cache = get_redis()
        fails_key = KEYS.LOGIN_FAILS.format(email=email)
        fails = cache.incr(fails_key)
        cache.expire(fails_key, LOCK_SECONDS)
        if fails >= MAX_LOGIN_FAILS:
            cache.set(KEYS.LOGIN_LOCK.format(email=email), "1", ex=LOCK_SECONDS)
            cache.delete(fails_key)
            raise TooManyRequestsError(f"Previse neuspesnih pokusaja. Nalog je blokiran na {LOCK_SECONDS // 60} minuta.")

    
    def logout(self, jti: str, expires_at: int) -> None:
        seconds_left = int(expires_at - time.time())
        if seconds_left > 0:
            get_redis().set(KEYS.JWT_BLOCKLIST.format(jti=jti), "1", ex=seconds_left)