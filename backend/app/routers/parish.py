from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_clergy
from app.database import get_db
from app.models import DeviceToken, NotificationLog, User
from app.schemas import BilingualText, DeviceRegistration, NotificationBroadcast, NotificationLogOut

router = APIRouter(prefix="/api/v1", tags=["parish"])


@router.get("/parish")
async def get_parish_info() -> dict:
    return {
        "name": {
            "uk": "Собор Пресвятої Євхаристії, УГКЦ • Нью-Вестмінстер",
            "en": "Holy Eucharist Ukrainian Catholic Cathedral • New Westminster",
        },
        "eparchy": {
            "uk": "Нью-Вестмінстерська єпархія УГКЦ (Британська Колумбія, Канада)",
            "en": "Ukrainian Catholic Eparchy of New Westminster (British Columbia, Canada)",
        },
        "address": "501 4th Avenue, New Westminster, BC V3L 1P3, Canada",
        "phone": "+1 (604) 522-7711",
        "email": "cathedral.nwe@gmail.com",
        "website": "https://www.heucc.co/uk",
        "office_hours": {
            "uk": "Неділя: 8:00 Утреня (EN), 9:00 Літургія (EN), 10:30 Літургія (UK) · Вт–Сб 8:45 · Сб 18:00 Вечірня",
            "en": "Sun: 8:00 AM Matins (EN), 9:00 AM Liturgy (EN), 10:30 AM Liturgy (UK) · Tue–Sat 8:45 AM · Sat 6:00 PM Vespers",
        },
        "donation_url": "https://www.heucc.co/uk/donate",
        "sacraments": [
            {
                "title": {"uk": "Свята Сповідь", "en": "Confession / Reconciliation"},
                "details": {
                    "uk": "За 30 хвилин до недільних і святкових Літургій або за домовленістю з духовенством собору.",
                    "en": "30 minutes prior to Sunday and Feast Day Liturgies, or by appointment with cathedral clergy.",
                },
            },
            {
                "title": {"uk": "Школа «Рідне Слово» та Іконописна школа", "en": "School 'RidneSlovo' & Iconography School"},
                "details": {
                    "uk": "Українська парафіяльна школа, хор «Svitlo», вівтарна дружина, молодіжна, жіноча та чоловіча спільноти.",
                    "en": "Ukrainian parish school, Choir 'Svitlo', altar servers, young adult, women's and men's groups.",
                },
            },
            {
                "title": {"uk": "Хрещення та Вінчання", "en": "Baptism & Holy Matrimony"},
                "details": {
                    "uk": "Зверніться до канцелярії собору: +1 (604) 522-7711 або cathedral.nwe@gmail.com.",
                    "en": "Please contact the cathedral office at +1 (604) 522-7711 or cathedral.nwe@gmail.com.",
                },
            },
            {
                "title": {"uk": "Допомога новоприбулим і волонтерство", "en": "Newcomer Support & Volunteering"},
                "details": {
                    "uk": "Собор підтримує новоприбулих українців у Британській Колумбії та організовує гуманітарну допомогу.",
                    "en": "The cathedral supports newly arrived Ukrainians in British Columbia and coordinates community outreach.",
                },
            },
        ],
    }


@router.post("/devices", status_code=status.HTTP_201_CREATED)
async def register_device(
    payload: DeviceRegistration,
    db: AsyncSession = Depends(get_db),
) -> dict:
    existing = (
        await db.execute(select(DeviceToken).where(DeviceToken.token == payload.token))
    ).scalar_one_or_none()
    if existing:
        existing.platform = payload.platform
        existing.language = payload.language
    else:
        db.add(
            DeviceToken(
                platform=payload.platform,
                token=payload.token,
                language=payload.language,
            )
        )
    await db.commit()
    return {"status": "registered", "platform": payload.platform, "language": payload.language}


@router.get("/notifications", response_model=list[NotificationLogOut])
async def list_notifications(
    _: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> list[NotificationLogOut]:
    rows = (
        await db.execute(select(NotificationLog).order_by(NotificationLog.created_at.desc()).limit(50))
    ).scalars().all()
    return [
        NotificationLogOut(
            id=r.id,
            title=BilingualText(uk=r.title_uk, en=r.title_en),
            body=BilingualText(uk=r.body_uk, en=r.body_en),
            target_topic=r.target_topic,
            sent_by=r.sent_by,
            recipient_count=r.recipient_count,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.post("/notifications", response_model=NotificationLogOut, status_code=status.HTTP_201_CREATED)
async def send_notification(
    payload: NotificationBroadcast,
    user: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> NotificationLogOut:
    devices_count = (await db.execute(select(func.count(DeviceToken.id)))).scalar() or 0
    log = NotificationLog(
        title_uk=payload.title_uk.strip(),
        title_en=payload.title_en.strip(),
        body_uk=payload.body_uk.strip(),
        body_en=payload.body_en.strip(),
        target_topic=payload.target_topic.strip() or "all",
        sent_by=user.full_name,
        recipient_count=devices_count,
    )
    db.add(log)
    await db.commit()
    await db.refresh(log)
    return NotificationLogOut(
        id=log.id,
        title=BilingualText(uk=log.title_uk, en=log.title_en),
        body=BilingualText(uk=log.body_uk, en=log.body_en),
        target_topic=log.target_topic,
        sent_by=log.sent_by,
        recipient_count=log.recipient_count,
        created_at=log.created_at,
    )
