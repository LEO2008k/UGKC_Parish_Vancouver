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
            "uk": "Парафія Покрови Пресвятої Богородиці УГКЦ • Ванкувер",
            "en": "Holy Protection of the Mother of God UGCC • Vancouver",
        },
        "eparchy": {
            "uk": "Нью-Вестмінстерська єпархія УГКЦ (Канада)",
            "en": "Ukrainian Catholic Eparchy of New Westminster (Canada)",
        },
        "address": "550 W 14th Ave, Vancouver, BC V5Z 1P6, Canada",
        "phone": "+1 (604) 879-5830",
        "email": "office@stmarysbc.com",
        "website": "https://stmarysbc.com",
        "office_hours": {
            "uk": "Вт–Пт: 9:30 – 15:30 • Сповідь за 30 хв до кожної Літургії",
            "en": "Tue–Fri: 9:30 AM – 3:30 PM • Confessions 30 min before every Liturgy",
        },
        "donation_url": "https://stmarysbc.com",
        "sacraments": [
            {
                "title": {"uk": "Свята Сповідь", "en": "Confession / Reconciliation"},
                "details": {
                    "uk": "За 30 хвилин до недільних і святкових Літургій або за домовленістю зі священником.",
                    "en": "30 minutes prior to Sunday and Feast Day Liturgies, or by appointment with the pastor.",
                },
            },
            {
                "title": {"uk": "Хрещення та Миропомазання", "en": "Baptism & Chrismation"},
                "details": {
                    "uk": "Зверніться до канцелярії парафії принаймні за 4 тижні для підготовчої зустрічі.",
                    "en": "Please contact the parish office at least 4 weeks in advance for preparation.",
                },
            },
            {
                "title": {"uk": "Вінчання (Подружжя)", "en": "Holy Matrimony"},
                "details": {
                    "uk": "Реєстрація та курс передшлюбної підготовки за 6 місяців до дати вінчання.",
                    "en": "Please contact the parish office at least 6 months prior for marriage preparation.",
                },
            },
            {
                "title": {"uk": "Єлеопомазання та відвідини хворих", "en": "Anointing of the Sick"},
                "details": {
                    "uk": "Повідомте настоятеля у разі госпіталізації чи потреби Святого Причастя вдома.",
                    "en": "Please notify the pastor if a family member is hospitalized or needs Holy Communion at home.",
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
