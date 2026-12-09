from __future__ import annotations

import re
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_clergy
from app.database import get_db
from app.models import DeviceToken, LivestreamArchive, LivestreamConfig, NotificationLog, User
from app.schemas import (
    BilingualText,
    LivestreamArchiveCreate,
    LivestreamArchiveItemOut,
    LivestreamStateOut,
    LivestreamUpdate,
)

router = APIRouter(prefix="/api/v1/livestream", tags=["livestream"])

YT_PATTERNS = [
    re.compile(r"(?:v=|youtu\.be/|youtube\.com/embed/|youtube\.com/live/)([A-Za-z0-9_-]{11})"),
]


def extract_youtube_id(url: str) -> str | None:
    if not url:
        return None
    for pat in YT_PATTERNS:
        m = pat.search(url)
        if m:
            return m.group(1)
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", url.strip()):
        return url.strip()
    return None


async def _get_or_create_cfg(db: AsyncSession) -> LivestreamConfig:
    cfg = (await db.execute(select(LivestreamConfig).where(LivestreamConfig.id == 1))).scalar_one_or_none()
    if not cfg:
        cfg = LivestreamConfig(id=1)
        db.add(cfg)
        await db.commit()
        await db.refresh(cfg)
    return cfg


@router.get("", response_model=LivestreamStateOut)
async def get_livestream(db: AsyncSession = Depends(get_db)) -> LivestreamStateOut:
    cfg = await _get_or_create_cfg(db)
    archives = (
        await db.execute(select(LivestreamArchive).order_by(LivestreamArchive.recorded_at.desc()))
    ).scalars().all()
    return LivestreamStateOut(
        is_live=cfg.is_live,
        youtube_url=cfg.youtube_url,
        youtube_embed_id=extract_youtube_id(cfg.youtube_url),
        channel_url=cfg.channel_url,
        title=BilingualText(uk=cfg.title_uk, en=cfg.title_en),
        updated_at=cfg.updated_at,
        archive=[
            LivestreamArchiveItemOut(
                id=a.id,
                title=BilingualText(uk=a.title_uk, en=a.title_en),
                youtube_url=a.youtube_url,
                youtube_embed_id=extract_youtube_id(a.youtube_url),
                recorded_at=a.recorded_at,
            )
            for a in archives
        ],
    )


@router.put("", response_model=LivestreamStateOut)
async def update_livestream(
    payload: LivestreamUpdate,
    user: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> LivestreamStateOut:
    cfg = await _get_or_create_cfg(db)
    if payload.is_live is not None:
        cfg.is_live = payload.is_live
    if payload.youtube_url is not None:
        cfg.youtube_url = payload.youtube_url.strip()
    if payload.channel_url is not None:
        cfg.channel_url = payload.channel_url.strip()
    if payload.title_uk is not None:
        cfg.title_uk = payload.title_uk.strip()
    if payload.title_en is not None:
        cfg.title_en = payload.title_en.strip()

    if payload.send_notification and cfg.is_live:
        devices_count = (await db.execute(select(func.count(DeviceToken.id)))).scalar() or 0
        db.add(
            NotificationLog(
                title_uk=f"Наживо: {cfg.title_uk}",
                title_en=f"Live Now: {cfg.title_en}",
                body_uk="Розпочалася пряма трансляція богослужіння на YouTube.",
                body_en="The parish YouTube live stream has started.",
                target_topic="livestream",
                sent_by=user.full_name,
                recipient_count=devices_count,
            )
        )

    await db.commit()
    return await get_livestream(db)


@router.post("/archive", response_model=LivestreamArchiveItemOut, status_code=status.HTTP_201_CREATED)
async def add_archive(
    payload: LivestreamArchiveCreate,
    _: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> LivestreamArchiveItemOut:
    item = LivestreamArchive(
        title_uk=payload.title_uk.strip(),
        title_en=payload.title_en.strip(),
        youtube_url=payload.youtube_url.strip(),
        recorded_at=payload.recorded_at or datetime.now(timezone.utc),
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return LivestreamArchiveItemOut(
        id=item.id,
        title=BilingualText(uk=item.title_uk, en=item.title_en),
        youtube_url=item.youtube_url,
        youtube_embed_id=extract_youtube_id(item.youtube_url),
        recorded_at=item.recorded_at,
    )


@router.delete("/archive/{archive_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
async def delete_archive(
    archive_id: str,
    _: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> Response:
    row = (await db.execute(select(LivestreamArchive).where(LivestreamArchive.id == archive_id))).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Archive item not found")
    await db.delete(row)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
