from datetime import date, timedelta

import pytest

from app.domain.catch_validators import clean_catch
from app.domain.errors import ValidationError

VALID = {
    "location_id": 1,
    "species": "  Som  ",
    "weight_kg": 8.5,
    "length_cm": 95,
    "caught_on": "2026-10-03",
}


def errors_for(changes):
    with pytest.raises(ValidationError) as caught:
        clean_catch({**VALID, **changes})
    return set(caught.value.details)


def test_valid_catch_is_cleaned():
    result = clean_catch(VALID)

    assert result["species"] == "som"
    assert result["caught_on"] == date(2026, 10, 3)
    assert result["image_url"] is None


def test_missing_fields_are_reported():
    with pytest.raises(ValidationError) as caught:
        clean_catch({})

    assert set(caught.value.details) == set(VALID)


def test_bad_numbers_are_rejected():
    assert errors_for({"weight_kg": "nan", "length_cm": -5}) == {"weight_kg", "length_cm"}


def test_future_date_is_rejected():
    tomorrow = (date.today() + timedelta(days=1)).isoformat()

    assert errors_for({"caught_on": tomorrow}) == {"caught_on"}


def test_species_must_be_text_and_image_must_be_upload():
    changes = {"species": ["a"], "image_url": "javascript:alert(1)"}

    assert errors_for(changes) == {"species", "image_url"}