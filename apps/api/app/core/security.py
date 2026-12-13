"""Password hashing (PBKDF2, Python standard library) and HS512 JWTs with the real claim names."""
from __future__ import annotations

import base64
import hashlib
import hmac
import os
import secrets
from datetime import timedelta

import jwt

from ..config import JWT_SECRET, settings
from .serialize import now_utc

_ITER = 120_000


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, _ITER)
    return f"pbkdf2${_ITER}${base64.b64encode(salt).decode()}${base64.b64encode(digest).decode()}"


def verify_password(password: str, stored: str | None) -> bool:
    if not stored:
        return False
    try:
        _, iters, salt_b64, digest_b64 = stored.split("$")
        digest = hashlib.pbkdf2_hmac("sha256", password.encode(), base64.b64decode(salt_b64), int(iters))
        return hmac.compare_digest(digest, base64.b64decode(digest_b64))
    except Exception:  # noqa: BLE001 - malformed hash means "no"
        return False


def random_password() -> str:
    return secrets.token_urlsafe(9)


def create_access_token(user_name: str, employee_id: str | None, member_id: str | None, role: str,
                        sandbox: str) -> str:
    """Claims as JwtUtil.generateAccessToken: sub, employeeId, memberId, roles (+ clone-only 'sbx')."""
    now = now_utc()
    claims = {
        "sub": user_name,
        "employeeId": employee_id,
        "memberId": member_id,
        "roles": [role] if role else [],
        "sbx": sandbox,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(milliseconds=settings.jwt_expiration_ms)).timestamp()),
    }
    return jwt.encode(claims, JWT_SECRET, algorithm="HS512")


def decode_token(token: str) -> dict:
    return jwt.decode(token, JWT_SECRET, algorithms=["HS512"])
