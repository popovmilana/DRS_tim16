"""Test podaci:  flask --app wsgi seed   (ili: seed --reset)

Temelj pravi samo korisnike. Lokacije dodaje Celina 3, a ulove Celina 1,
svaka u svoju funkciju u ovom fajlu, koju pozove iz run_seed.
"""
from datetime import date

import click
from werkzeug.security import generate_password_hash

from ..domain.enums import Role
from ..extensions import db
from ..infrastructure.db.models import Catch, Comment, Favorite, Location, Rating, User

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


def seed_locations():
    """Celina 3: tri lokacije autora, ocene i komentar ribolovca."""
    autor = db.session.scalar(db.select(User).filter_by(email="autor@ribolov.rs"))
    ribolovac = db.session.scalar(db.select(User).filter_by(email="ribolovac@ribolov.rs"))

    dunav = Location(
        author_id=autor.id, name="Dunav kod Banatske Palanke", latitude=44.8217, longitude=21.3389,
        water_type="reka", target_fish=["som", "smuđ", "deverika"],
        season="prolece i jesen", time_of_day="rano jutro i sumrak", trip_duration="ceo dan",
        difficulty="srednji", recommended_anglers=3,
        equipment="feeder stap 3.6 m, najlon 0.25 mm; mamci: crvi, kukuruz",
        technique="Zabaciti feeder 30-40 m od obale, primamu obnavljati na 15 minuta.",
        night_fishing=True, is_free=True,
    )
    srebrno = Location(
        author_id=autor.id, name="Srebrno jezero", latitude=44.7745, longitude=21.4058,
        water_type="jezero", target_fish=["šaran", "amur"],
        season="leto", time_of_day="noc", trip_duration="vikend",
        difficulty="pocetnik", recommended_anglers=4,
        equipment="saranski stap, bojli 20 mm", technique="Hair rig sa bojlijem, tiho zabacivanje uz trsku.",
        night_fishing=True, kid_friendly=True, permit_required=True,
    )
    tisa = Location(
        author_id=autor.id, name="Tisa kod Titela", latitude=45.2060, longitude=20.2950,
        water_type="reka", target_fish=["štuka", "grgeč"],
        season="jesen i zima", time_of_day="pre podne", trip_duration="pola dana",
        difficulty="napredni", recommended_anglers=2,
        equipment="spin stap, varalice 5-10 cm", technique="Spinovanje uz kamenje i potopljeno drvece.",
        permit_required=True,
    )
    db.session.add_all([dunav, srebrno, tisa])
    db.session.flush()

    db.session.add_all([
        Rating(user_id=ribolovac.id, location_id=dunav.id, value=5),
        Rating(user_id=ribolovac.id, location_id=srebrno.id, value=4),
        Favorite(user_id=ribolovac.id, location_id=dunav.id),
        Comment(
            user_id=ribolovac.id, location_id=dunav.id, title="Odlican som",
            text="Uhvatila sam soma od 8 kg na kedera, preporuka za jesen.",
        ),
    ])
def seed_catches():
    """Celina 1: ulovi ribolovca na lokacijama iz seed_locations."""
    ribolovac = db.session.scalar(db.select(User).filter_by(email="ribolovac@ribolov.rs"))
    dunav = db.session.scalar(db.select(Location).filter_by(name="Dunav kod Banatske Palanke"))
    srebrno = db.session.scalar(db.select(Location).filter_by(name="Srebrno jezero"))

    db.session.add_all([
        Catch(
            user_id=ribolovac.id, location_id=dunav.id, species="som",
            weight_kg=8.2, length_cm=104, caught_on=date(2026, 10, 3),
        ),
        Catch(
            user_id=ribolovac.id, location_id=dunav.id, species="smuđ",
            weight_kg=2.1, length_cm=58, caught_on=date(2026, 11, 14),
        ),
        Catch(
            user_id=ribolovac.id, location_id=srebrno.id, species="šaran",
            weight_kg=6.5, length_cm=71, caught_on=date(2026, 9, 20),
        ),
    ])


def run_seed(reset=False):
    if reset:
        db.drop_all()
        db.create_all()
    if db.session.scalar(db.select(User).limit(1)) is not None:
        click.echo("Baza vec ima podatke, preskacem (koristi --reset).")
        return

    seed_users()
    seed_locations()  # Celina 3
    seed_catches()  # Celina 1

    db.session.commit()
    click.echo(f"Ubaceni test podaci. Lozinka za sve naloge: {PASSWORD}")


def register_seed_command(app):
    @app.cli.command("seed")
    @click.option("--reset", is_flag=True, help="Obrisi sve tabele i napravi ih ponovo.")
    def seed(reset):
        run_seed(reset)