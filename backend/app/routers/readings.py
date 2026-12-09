from __future__ import annotations

from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_clergy
from app.database import get_db
from app.models import DailyReading, User
from app.schemas import BilingualText, DailyReadingCreate, DailyReadingOut

router = APIRouter(prefix="/api/v1/daily-readings", tags=["daily-readings"])


def _to_out(r: DailyReading) -> DailyReadingOut:
    return DailyReadingOut(
        id=r.id,
        reading_date=r.reading_date,
        feast=BilingualText(uk=r.feast_uk, en=r.feast_en),
        fast_level=r.fast_level,
        epistle_ref=BilingualText(uk=r.epistle_uk, en=r.epistle_en),
        gospel_ref=BilingualText(uk=r.gospel_uk, en=r.gospel_en),
        reflection=BilingualText(uk=r.reflection_uk, en=r.reflection_en),
        audio_reflection_url=r.audio_reflection_url,
    )


@router.get("", response_model=list[DailyReadingOut])
async def list_readings(
    reading_date: date | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> list[DailyReadingOut]:
    stmt = select(DailyReading).order_by(DailyReading.reading_date.asc())
    if reading_date:
        stmt = stmt.where(DailyReading.reading_date == reading_date)
    rows = (await db.execute(stmt)).scalars().all()
    return [_to_out(r) for r in rows]


@router.get("/today", response_model=DailyReadingOut)
async def get_today_reading(db: AsyncSession = Depends(get_db)) -> DailyReadingOut:
    today = date.today()
    row = (
        await db.execute(select(DailyReading).where(DailyReading.reading_date == today))
    ).scalar_one_or_none()
    if not row:
        row = (
            await db.execute(
                select(DailyReading)
                .where(DailyReading.reading_date >= today)
                .order_by(DailyReading.reading_date.asc())
                .limit(1)
            )
        ).scalar_one_or_none()
    if not row:
        row = (
            await db.execute(select(DailyReading).order_by(DailyReading.reading_date.desc()).limit(1))
        ).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="No daily readings available")
    return _to_out(row)


@router.post("", response_model=DailyReadingOut, status_code=status.HTTP_201_CREATED)
async def upsert_reading(
    payload: DailyReadingCreate,
    _: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> DailyReadingOut:
    row = (
        await db.execute(select(DailyReading).where(DailyReading.reading_date == payload.reading_date))
    ).scalar_one_or_none()
    if row:
        row.feast_uk = payload.feast_uk.strip()
        row.feast_en = payload.feast_en.strip()
        row.fast_level = payload.fast_level
        row.epistle_uk = payload.epistle_uk.strip()
        row.epistle_en = payload.epistle_en.strip()
        row.gospel_uk = payload.gospel_uk.strip()
        row.gospel_en = payload.gospel_en.strip()
        row.reflection_uk = payload.reflection_uk.strip()
        row.reflection_en = payload.reflection_en.strip()
        row.audio_reflection_url = payload.audio_reflection_url
    else:
        row = DailyReading(
            reading_date=payload.reading_date,
            feast_uk=payload.feast_uk.strip(),
            feast_en=payload.feast_en.strip(),
            fast_level=payload.fast_level,
            epistle_uk=payload.epistle_uk.strip(),
            epistle_en=payload.epistle_en.strip(),
            gospel_uk=payload.gospel_uk.strip(),
            gospel_en=payload.gospel_en.strip(),
            reflection_uk=payload.reflection_uk.strip(),
            reflection_en=payload.reflection_en.strip(),
            audio_reflection_url=payload.audio_reflection_url,
        )
        db.add(row)

    await db.commit()
    await db.refresh(row)
    return _to_out(row)
