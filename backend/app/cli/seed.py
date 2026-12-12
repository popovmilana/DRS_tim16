"""Test podaci:  flask --app wsgi seed   (ili: seed --reset)

Temelj pravi samo korisnike. Lokacije dodaje Celina 3, a ulove Celina 1,
svaka u svoju funkciju u ovom fajlu, koju pozove iz run_seed.
"""
from datetime import date

import click
from werkzeug.security import generate_password_hash

from ..domain.enums import Role
from ..extensions import db
from ..infrastructure.db.models import User

PASSWORD = "Test123!"


def _user(email, first, last, role, gender="muski"):
    return User(
        first_name=first, last_name=last, email=email,
        password_hash=generate_password_hash(PASSWORD),
        birth_date=date(1999, 5, 17), gender=gender, country="Srbija",
        street="Bulevar oslobodjenja", street_number="10", role=role.value,
    )


def seed_users():
    db.session.add_all([
        _user("admin@ribolov.rs", "Ana", "Admin", Role.ADMIN, "zenski"),
        _user("autor@ribolov.rs", "Marko", "Markovic", Role.AUTOR),
        _user("ribolovac@ribolov.rs", "Jelena", "Jovanovic", Role.RIBOLOVAC, "zenski"),
    ])
    db.session.flush()  # korisnici dobijaju id


def run_seed(reset=False):
    if reset:
        db.drop_all()
        db.create_all()
    if db.session.scalar(db.select(User).limit(1)) is not None:
        click.echo("Baza vec ima podatke, preskacem (koristi --reset).")
        return

    seed_users()
    # Celina 3 ovde dodaje: seed_locations()
    # Celina 1 ovde dodaje: seed_catches()

    db.session.commit()
    click.echo(f"Ubaceni test podaci. Lozinka za sve naloge: {PASSWORD}")


def register_seed_command(app):
    @app.cli.command("seed")
    @click.option("--reset", is_flag=True, help="Obrisi sve tabele i napravi ih ponovo.")
    def seed(reset):
        run_seed(reset)