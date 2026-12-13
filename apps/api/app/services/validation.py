"""Bean-validation style checks that end in 400 VALIDATION_ERROR with the field messages joined by ', '."""
from __future__ import annotations

import re

from ..core.errors import BusinessException, ErrorCodes

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class ValidationFailed(Exception):
    def __init__(self, messages: list[str]):
        super().__init__(", ".join(messages))
        self.messages = messages


def require_fields(body: dict, rules: list[tuple[str, str]]) -> None:
    errors = []
    for key, message in rules:
        value = body.get(key)
        if value is None or (isinstance(value, str) and not value.strip()):
            errors.append(message)
    if errors:
        raise ValidationFailed(errors)


def normalize_phone(raw: str | None) -> str | None:
    """PhoneNumbers.normalize: digits only, last 10 digits."""
    if raw is None:
        return None
    digits = re.sub(r"\D", "", str(raw))
    if not digits:
        return None
    return digits[-10:] if len(digits) > 10 else digits


def is_valid_phone(normalized: str | None) -> bool:
    return normalized is not None and len(normalized) == 10


def is_valid_email(email: str | None) -> bool:
    return email is not None and bool(EMAIL_RE.match(email.strip()))


def validation_error(message: str) -> BusinessException:
    return BusinessException(ErrorCodes.VALIDATION_ERROR, message)
