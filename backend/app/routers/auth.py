from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    needs_rehash,
    require_admin,
    validate_password_strength,
    verify_password,
)
from app.config import get_settings
from app.database import get_db
from app.models import User
from app.schemas import (
    ChangePasswordRequest,
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserCreate,
    UserPublic,
)
from app.security import client_ip, rate_limiter

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def _to_user_public(u: User) -> UserPublic:
    return UserPublic(
        id=u.id,
        username=u.username,
        email=u.email,
        full_name=u.full_name,
        role=u.role,
    )


def _set_session_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=settings.cookie_name,
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="strict",
        max_age=settings.jwt_expire_minutes * 60,
        path="/",
    )


@router.post("/login", response_model=TokenResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    settings = get_settings()
    ip = client_ip(request)
    rate_limiter.check(f"login:{ip}", max_requests=15, window_seconds=settings.login_window_seconds)

    ident = payload.identifier()
    if not ident:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Login or email is required")

    result = await db.execute(
        select(User).where(
            or_(User.username == ident, User.email == ident),
            User.is_active.is_(True),
        )
    )
    user = result.scalar_one_or_none()
    now = datetime.now(timezone.utc)

    if user and user.locked_until:
        locked_until = user.locked_until if user.locked_until.tzinfo else user.locked_until.replace(tzinfo=timezone.utc)
        if locked_until > now:
            retry_secs = max(1, int((locked_until - now).total_seconds()))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Account temporarily locked due to repeated failed logins. Try again later.",
                headers={"Retry-After": str(retry_secs)},
            )

    if not user or not verify_password(payload.password, user.password_hash):
        if user:
            user.failed_login_attempts += 1
            if user.failed_login_attempts >= settings.login_max_attempts:
                user.locked_until = now + timedelta(seconds=settings.login_window_seconds)
                user.failed_login_attempts = 0
            await db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid login or password")

    # Reset failed counter and transparently upgrade legacy hashes to Argon2id
    user.failed_login_attempts = 0
    user.locked_until = None
    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(payload.password)
    await db.commit()

    token = create_access_token(user)
    _set_session_cookie(response, token)
    return TokenResponse(access_token=token, user=_to_user_public(user))


@router.post("/logout", status_code=status.HTTP_200_OK)
async def logout(
    response: Response,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """Revoke all existing sessions for this user by incrementing token_version and clearing cookie."""
    user.token_version += 1
    await db.commit()
    settings = get_settings()
    response.delete_cookie(key=settings.cookie_name, path="/")
    return {"status": "logged_out"}


@router.post("/change-password", status_code=status.HTTP_200_OK)
async def change_password(
    payload: ChangePasswordRequest,
    response: Response,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Current password is incorrect")

    min_len = 12 if user.role in ("admin", "priest") else 10
    validate_password_strength(payload.new_password, min_length=min_len)

    user.password_hash = hash_password(payload.new_password)
    user.token_version += 1
    await db.commit()

    new_token = create_access_token(user)
    _set_session_cookie(response, new_token)
    return {"status": "password_updated", "access_token": new_token}


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
) -> TokenResponse:
    rate_limiter.check(f"register:{client_ip(request)}", max_requests=5, window_seconds=3600)
    validate_password_strength(payload.password, min_length=10)

    username = payload.username.strip().lower()
    email = payload.email.strip().lower()
    existing = (
        await db.execute(select(User).where(or_(User.username == username, User.email == email)))
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail="Username or email already registered")

    user = User(
        username=username,
        email=email,
        full_name=payload.full_name.strip(),
        role="member",
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    token = create_access_token(user)
    _set_session_cookie(response, token)
    return TokenResponse(access_token=token, user=_to_user_public(user))


@router.get("/me", response_model=UserPublic)
async def me(user: User = Depends(get_current_user)) -> UserPublic:
    return _to_user_public(user)


@router.get("/users", response_model=list[UserPublic])
async def list_users(
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> list[UserPublic]:
    rows = (await db.execute(select(User).order_by(User.created_at.desc()))).scalars().all()
    return [_to_user_public(u) for u in rows]


@router.post("/users", response_model=UserPublic, status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: UserCreate,
    _: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> UserPublic:
    min_len = 12 if payload.role in ("admin", "priest") else 10
    validate_password_strength(payload.password, min_length=min_len)

    username = payload.username.strip().lower()
    email = payload.email.strip().lower()
    existing = (
        await db.execute(select(User).where(or_(User.username == username, User.email == email)))
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail="Username or email already exists")

    user = User(
        username=username,
        email=email,
        full_name=payload.full_name.strip(),
        role=payload.role,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return _to_user_public(user)
