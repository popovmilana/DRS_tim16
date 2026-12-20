"""Celina 4 – pregled i izmena sopstvenog profila i promena lozinke.

Profil uvek pripada prijavljenom korisniku (id iz JWT-a), pa niko ne moze da menja tudji profil.
"""
from typing import Any, Dict

from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from ...domain.errors import ConflictError, NotFoundError, ValidationError
from ...domain.profile_validators import clean_password_change, clean_profile
from ...infrastructure.db.models import User
from ...infrastructure.db.repositories.user_repository import UserRepository

EMAIL_TAKEN = ("Nalog sa ovim imejlom već postoji.", {"email": "Imejl je zauzet."})


class ProfileService:
    def __init__(self, repository: UserRepository = None):
        self.repository = repository or UserRepository()

    def get_profile(self, user_id: int) -> Dict[str, Any]:
        return self._get_user(user_id).to_dict()

    def update_profile(self, user_id: int, data: Any) -> Dict[str, Any]:
        user = self._get_user(user_id)
        fields = clean_profile(data)

        if "email" in fields and fields["email"] != user.email:
            other = self.repository.find_by_email(fields["email"])
            if other is not None and other.id != user.id:
                raise ConflictError(*EMAIL_TAKEN)

        for name, value in fields.items():
            setattr(user, name, value)
        try:
            self.repository.commit()
        except IntegrityError:  # dva zahteva sa istim imejlom u isto vreme
            self.repository.rollback()
            raise ConflictError(*EMAIL_TAKEN)
        return user.to_dict()

    def change_password(self, user_id: int, data: Any) -> None:
        user = self._get_user(user_id)
        passwords = clean_password_change(data)
        if not check_password_hash(user.password_hash, passwords["current_password"]):
            # 400, a ne 401: 401 bi na klijentu izazvao odjavu
            raise ValidationError("Pogrešna trenutna lozinka.", {"current_password": "Pogrešna lozinka."})
        user.password_hash = generate_password_hash(passwords["new_password"])
        self.repository.commit()

    def _get_user(self, user_id: int) -> User:
        user = self.repository.get(user_id)
        if user is None:  # npr. nalog obrisan dok je token jos vazio
            raise NotFoundError("Korisnik ne postoji.")
        return user