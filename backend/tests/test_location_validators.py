"""Celina 3 – testovi pravila za lokacije, ocene i komentare (bez baze)."""
import pytest

from app.domain.errors import ValidationError
from app.domain.location_validators import clean_comment, clean_location, clean_rating


def valid_location(**changes):
    data = {
        "name": "Dunav kod Banatske Palanke",
        "latitude": 44.82,
        "longitude": 21.34,
        "water_type": "Reka",
        "target_fish": ["Som", "smudj", "som", " "],
        "difficulty": "srednji",
        "recommended_anglers": "3",
        "tags": {"night_fishing": True},
    }
    data.update(changes)
    return data


def errors_of(data):
    with pytest.raises(ValidationError) as info:
        clean_location(data)
    return info.value.details


def test_valid_location_is_cleaned():
    clean = clean_location(valid_location())
    assert clean["water_type"] == "reka"
    assert clean["target_fish"] == ["som", "smudj"]  # mala slova, bez duplikata i praznih
    assert clean["recommended_anglers"] == 3
    assert clean["night_fishing"] is True and clean["is_free"] is False


def test_required_fields():
    errors = errors_of({})
    for field in ("name", "latitude", "longitude", "water_type", "difficulty", "target_fish"):
        assert field in errors


@pytest.mark.parametrize("lat, lon", [(90.1, 0), (-91, 0), (0, 180.5), (0, -181)])
def test_coordinates_out_of_range(lat, lon):
    errors = errors_of(valid_location(latitude=lat, longitude=lon))
    assert "latitude" in errors or "longitude" in errors


def test_coordinate_edges_are_allowed():
    clean = clean_location(valid_location(latitude=-90, longitude=180))
    assert (clean["latitude"], clean["longitude"]) == (-90.0, 180.0)


def test_coordinates_must_be_numbers():
    errors = errors_of(valid_location(latitude="sever", longitude=True))
    assert errors["latitude"] == "Mora biti broj."
    assert errors["longitude"] == "Mora biti broj."


def test_unknown_difficulty_and_bad_anglers():
    errors = errors_of(valid_location(difficulty="ekspert", recommended_anglers=0))
    assert "difficulty" in errors and "recommended_anglers" in errors


def test_too_long_name():
    assert "name" in errors_of(valid_location(name="a" * 129))


@pytest.mark.parametrize("value", [0, 6, 3.5, "4", True, None])
def test_invalid_rating(value):
    with pytest.raises(ValidationError):
        clean_rating({"value": value})


def test_valid_rating():
    assert clean_rating({"value": 5}) == 5


def test_comment_requires_title_and_text():
    with pytest.raises(ValidationError) as info:
        clean_comment({"title": " ", "image_url": None})
    assert set(info.value.details) == {"title", "text"}
    assert clean_comment({"title": "Naslov", "text": "Tekst"})["image_url"] is None
