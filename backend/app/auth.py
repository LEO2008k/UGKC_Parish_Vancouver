from __future__ import annotations

import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.database import get_db
from app.models import User

bearer_scheme = HTTPBearer(auto_error=False)

# OWASP-recommended Argon2id parameters (64 MiB RAM, 3 iterations, 2 threads)
_argon2 = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=2,
    hash_len=32,
    salt_len=16,
)

# Ephemeral fallback secret ONLY for non-production/test environments when JWT_SECRET is unset
_EPHEMERAL_DEV_SECRET = secrets.token_urlsafe(48)


def _get_jwt_secret() -> str:
    settings = get_settings()
    if settings.jwt_secret and len(settings.jwt_secret) >= 32:
        return settings.jwt_secret
    if settings.environment == "production":
        raise RuntimeError("JWT_SECRET must be set to at least 32 random characters in production")
    return settings.jwt_secret or _EPHEMERAL_DEV_SECRET


def validate_password_strength(password: str, min_length: int = 10) -> None:
    if len(password) < min_length:
        raise HTTPException(
            status_code=400,
            detail=f"Password must be at least {min_length} characters long",
        )
    if not re.search(r"[A-Z]", password) or not re.search(r"[a-z]", password) or not re.search(r"\d", password):
        raise HTTPException(
            status_code=400,
            detail="Password must contain uppercase, lowercase letters, and at least one digit",
        )


def hash_password(password: str) -> str:
    """Hash password using Argon2id (memory-hard, OWASP #1 recommendation)."""
    return _argon2.hash(password)


def verify_password(password: str, stored_hash: str) -> bool:
    if stored_hash.startswith("$argon2"):
        try:
            return _argon2.verify(stored_hash, password)
        except (VerifyMismatchError, VerificationError, InvalidHashError):
            return False

    # Legacy PBKDF2-SHA256 verification fallback for seamless migration
    try:
        scheme, iters_s, salt, expected_hex = stored_hash.split("$", 3)
        if scheme != "pbkdf2_sha256":
            return False
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), int(iters_s))
        return hmac.compare_digest(dk.hex(), expected_hex)
    except Exception:
        return False


def needs_rehash(stored_hash: str) -> bool:
    if not stored_hash.startswith("$argon2"):
        return True
    return _argon2.check_needs_rehash(stored_hash)


def create_access_token(user: User) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=settings.jwt_expire_minutes)
    payload = {
        "sub": user.id,
        "usr": user.username,
        "role": user.role,
        "ver": user.token_version,
        "iat": now,
        "exp": expire,
        "jti": secrets.token_hex(16),
    }
    return jwt.encode(payload, _get_jwt_secret(), algorithm=settings.jwt_algorithm)


def _extract_token(request: Request, credentials: HTTPAuthorizationCredentials | None) -> str | None:
    if credentials and credentials.credentials:
        return credentials.credentials
    settings = get_settings()
    cookie_token = request.cookies.get(settings.cookie_name)
    if cookie_token:
        # CSRF protection for cookie-authenticated mutating requests
        if request.method not in ("GET", "HEAD", "OPTIONS"):
            if request.headers.get("x-requested-with") != "XMLHttpRequest":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Missing CSRF protection header",
                )
        return cookie_token
    return None


async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    token = _extract_token(request, credentials)
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")

    settings = get_settings()
    try:
        payload = jwt.decode(token, _get_jwt_secret(), algorithms=[settings.jwt_algorithm])
        user_id = payload.get("sub")
        token_ver = payload.get("ver")
        if not user_id or token_ver is None:
            raise ValueError("Invalid token claims")
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

    result = await db.execute(select(User).where(User.id == user_id, User.is_active.is_(True)))
    user = result.scalar_one_or_none()
    if user is None or user.token_version != token_ver:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session revoked or expired")
    return user


async def require_clergy(user: User = Depends(get_current_user)) -> User:
    if user.role not in ("admin", "priest"):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Clergy or admin access required")
    return user


async def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Administrator access required")
    return user
