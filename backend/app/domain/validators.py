import re
from typing import Any, Dict

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def require_fields(data: Dict[str, Any], *fields: str) -> Dict[str, str]:
    errors = {}
    for field in fields:
        value = data.get(field)
        if value is None or (isinstance(value, str) and not value.strip()):
            errors[field] = "Obavezno polje."
    return errors


def validate_email(value: Any) -> Dict[str, str]:
    if not isinstance(value, str) or not EMAIL_RE.match(value.strip()):
        return {"email": "Neispravan imejl."}
    return {}