"""Test podaci:  flask --app wsgi seed   (ili: seed --reset)

Temelj pravi samo korisnike. Lokacije dodaje Celina 3, a ulove Celina 1,
svaka u svoju funkciju u ovom fajlu, koju pozove iz run_seed.
"""
from datetime import date

import click
from werkzeug.security import generate_password_hash

from ..domain.enums import Role
from ..extensions import db
from ..infrastructure.db.models import Comment, Favorite, Location, Rating, User
from ..infrastructure.cache.listings_cache import invalidate_listings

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

def seed_ranked_authors():
    """Celina 2: dodatni autori sa ocenjenim lokacijama."""

    fisherman = db.session.scalar(
        db.select(User).filter_by(email="ribolovac@ribolov.rs")
    )

    if fisherman is None:
        fisherman = _user(
            "ribolovac@ribolov.rs",
            "Jelena",
            "Jovanović",
            Role.RIBOLOVAC,
            "zenski",
        )
        db.session.add(fisherman)
        db.session.flush()

    authors = [
        {
            "email": "autor@ribolov.rs",
            "first": "Marko",
            "last": "Marković",
            "gender": "muski",
            "location": "Dunav kod Futoga",
            "latitude": 45.23,
            "longitude": 19.69,
            "water_type": "reka",
            "fish": ["som", "smuđ"],
            "rating": 4,
        },
        {
            "email": "autor2@ribolov.rs",
            "first": "Nikola",
            "last": "Petrović",
            "gender": "muski",
            "location": "Palićko jezero",
            "latitude": 46.09,
            "longitude": 19.75,
            "water_type": "jezero",
            "fish": ["šaran", "amur"],
            "rating": 5,
        },
        {
            "email": "autor3@ribolov.rs",
            "first": "Milica",
            "last": "Ilić",
            "gender": "zenski",
            "location": "Tisa kod Bečeja",
            "latitude": 45.62,
            "longitude": 20.06,
            "water_type": "reka",
            "fish": ["som", "deverika"],
            "rating": 4,
        },
        {
            "email": "autor4@ribolov.rs",
            "first": "Stefan",
            "last": "Janković",
            "gender": "muski",
            "location": "Dunav kod Beočina",
            "latitude": 45.23,
            "longitude": 19.73,
            "water_type": "reka",
            "fish": ["smuđ", "štuka"],
            "rating": 3,
        },
        {
            "email": "autor5@ribolov.rs",
            "first": "Jovana",
            "last": "Đorđević",
            "gender": "zenski",
            "location": "Kanal DTD kod Kulpina",
            "latitude": 45.40,
            "longitude": 19.58,
            "water_type": "kanal",
            "fish": ["šaran", "babuška"],
            "rating": 2,
        },
    ]

    for item in authors:
        author = db.session.scalar(
            db.select(User).filter_by(email=item["email"])
        )

        if author is None:
            author = _user(
                item["email"],
                item["first"],
                item["last"],
                Role.AUTOR,
                item["gender"],
            )

            db.session.add(author)
            db.session.flush()

        if author.role != Role.AUTOR.value:
            continue

        location = db.session.scalar(
            db.select(Location).filter_by(
                author_id=author.id,
                name=item["location"],
            )
        )

        if location is None:
            location = Location(
                author_id=author.id,
                name=item["location"],
                latitude=item["latitude"],
                longitude=item["longitude"],
                water_type=item["water_type"],
                target_fish=item["fish"],
                difficulty="pocetnik",
                recommended_anglers=3,
                is_free=True,
            )

            db.session.add(location)
            db.session.flush()

        rating = db.session.scalar(
            db.select(Rating).filter_by(
                user_id=fisherman.id,
                location_id=location.id,
            )
        )

        if rating is None:
            db.session.add(
                Rating(
                    user_id=fisherman.id,
                    location_id=location.id,
                    value=item["rating"],
                )
            )

def run_seed(reset=False, add_authors=False):
    if reset and add_authors:
        raise click.UsageError(
            "Opcije --reset i --add-authors ne mogu zajedno."
        )

    if reset:
        db.drop_all()
        db.create_all()

    has_users = (
        db.session.scalar(db.select(User).limit(1)) is not None
    )

    if has_users and not add_authors:
        click.echo(
            "Baza vec ima podatke. Koristi --add-authors za dopunu autora."
        )
        return

    if not has_users:
        seed_users()
        seed_locations()  # Celina 3
        # Celina 1 ovde dodaje: seed_catches()

    seed_ranked_authors()  # Celina 2

    db.session.commit()

    invalidate_listings()

    click.echo(
        f"Test podaci su spremni. Lozinka za nove naloge: {PASSWORD}"
    )


def register_seed_command(app):
    @app.cli.command("seed")
    @click.option(
        "--reset",
        is_flag=True,
        help="Obrisi sve tabele i napravi ih ponovo.",
    )
    @click.option(
        "--add-authors",
        is_flag=True,
        help="Dodaj nedostajuce test autore i ocenjene lokacije.",
    )
    def seed(reset, add_authors):
        run_seed(reset, add_authors)