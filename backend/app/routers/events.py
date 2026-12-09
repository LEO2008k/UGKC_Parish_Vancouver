from __future__ import annotations

from datetime import timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_clergy
from app.database import get_db
from app.models import ParishEvent, User
from app.schemas import BilingualText, ParishEventCreate, ParishEventOut

router = APIRouter(prefix="/api/v1/events", tags=["events"])


def _to_out(ev: ParishEvent) -> ParishEventOut:
    return ParishEventOut(
        id=ev.id,
        title=BilingualText(uk=ev.title_uk, en=ev.title_en),
        description=BilingualText(uk=ev.description_uk, en=ev.description_en),
        start_time=ev.start_time,
        end_time=ev.end_time,
        category=ev.category,
        liturgical_language=ev.liturgical_language,
        location=ev.location,
        is_feast=ev.is_feast,
    )


@router.get("", response_model=list[ParishEventOut])
async def list_events(
    category: str | None = Query(default=None),
    feasts_only: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
) -> list[ParishEventOut]:
    stmt = select(ParishEvent).order_by(ParishEvent.start_time.asc())
    if category and category != "all":
        stmt = stmt.where(ParishEvent.category == category)
    if feasts_only:
        stmt = stmt.where(ParishEvent.is_feast.is_(True))
    rows = (await db.execute(stmt)).scalars().all()
    return [_to_out(r) for r in rows]


@router.post("", response_model=ParishEventOut, status_code=status.HTTP_201_CREATED)
async def create_event(
    payload: ParishEventCreate,
    _: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> ParishEventOut:
    ev = ParishEvent(
        title_uk=payload.title_uk.strip(),
        title_en=payload.title_en.strip(),
        description_uk=payload.description_uk.strip(),
        description_en=payload.description_en.strip(),
        start_time=payload.start_time,
        end_time=payload.end_time,
        category=payload.category.strip().lower(),
        liturgical_language=payload.liturgical_language.strip(),
        location=payload.location.strip(),
        is_feast=payload.is_feast,
    )
    db.add(ev)
    await db.commit()
    await db.refresh(ev)
    return _to_out(ev)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
async def delete_event(
    event_id: str,
    _: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> Response:
    row = (await db.execute(select(ParishEvent).where(ParishEvent.id == event_id))).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Event not found")
    await db.delete(row)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def _ics_escape(value: str) -> str:
    return value.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


@router.get("/{event_id}/ics")
async def export_event_ics(event_id: str, db: AsyncSession = Depends(get_db)) -> Response:
    ev = (await db.execute(select(ParishEvent).where(ParishEvent.id == event_id))).scalar_one_or_none()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")

    start_utc = ev.start_time.astimezone(timezone.utc) if ev.start_time.tzinfo else ev.start_time.replace(tzinfo=timezone.utc)
    end_dt = ev.end_time or (start_utc + timedelta(hours=1, minutes=15))
    end_utc = end_dt.astimezone(timezone.utc) if end_dt.tzinfo else end_dt.replace(tzinfo=timezone.utc)

    ics = "\r\n".join(
        [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Holy Protection UGCC Vancouver//Parish App//EN",
            "CALSCALE:GREGORIAN",
            "METHOD:PUBLISH",
            "BEGIN:VEVENT",
            f"UID:{ev.id}@ugccvancouver.ca",
            f"DTSTART:{start_utc.strftime('%Y%m%dT%H%M%SZ')}",
            f"DTEND:{end_utc.strftime('%Y%m%dT%H%M%SZ')}",
            f"SUMMARY:{_ics_escape(ev.title_uk + ' / ' + ev.title_en)}",
            f"DESCRIPTION:{_ics_escape(ev.description_uk + ' | ' + ev.description_en)}",
            f"LOCATION:{_ics_escape(ev.location)}",
            "END:VEVENT",
            "END:VCALENDAR",
            "",
        ]
    )
    return Response(
        content=ics,
        media_type="text/calendar; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="ugcc-event-{ev.id[:8]}.ics"'},
    )
