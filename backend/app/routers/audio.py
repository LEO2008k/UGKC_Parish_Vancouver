from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_clergy
from app.database import get_db
from app.models import AudioPrayer, DeviceToken, NotificationLog, User
from app.schemas import AudioPrayerOut, BilingualOptionalUrl, BilingualText
from app.storage import ALLOWED_AUDIO_EXTS, MediaStorage

router = APIRouter(prefix="/api/v1/audio", tags=["audio"])


def _to_out(item: AudioPrayer) -> AudioPrayerOut:
    return AudioPrayerOut(
        id=item.id,
        category=item.category,
        duration_sec=item.duration_sec,
        title=BilingualText(uk=item.title_uk, en=item.title_en),
        speaker=BilingualText(uk=item.speaker_uk, en=item.speaker_en),
        audio_url=BilingualOptionalUrl(uk=item.audio_url_uk, en=item.audio_url_en),
        text=BilingualText(uk=item.text_uk, en=item.text_en),
        updated_at=item.updated_at,
    )


@router.get("", response_model=list[AudioPrayerOut])
async def list_audio(
    category: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
) -> list[AudioPrayerOut]:
    stmt = select(AudioPrayer).order_by(AudioPrayer.updated_at.desc())
    if category and category != "all":
        stmt = stmt.where(AudioPrayer.category == category)
    rows = (await db.execute(stmt)).scalars().all()
    return [_to_out(r) for r in rows]


@router.get("/{audio_id}", response_model=AudioPrayerOut)
async def get_audio(audio_id: str, db: AsyncSession = Depends(get_db)) -> AudioPrayerOut:
    row = (await db.execute(select(AudioPrayer).where(AudioPrayer.id == audio_id))).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Audio prayer not found")
    return _to_out(row)


@router.post("", response_model=AudioPrayerOut, status_code=status.HTTP_201_CREATED)
async def create_audio(
    category: str = Form(...),
    title_uk: str = Form(...),
    title_en: str = Form(...),
    text_uk: str = Form(""),
    text_en: str = Form(""),
    speaker_uk: str = Form("Отець настоятель"),
    speaker_en: str = Form("Parish Pastor"),
    duration_sec: int = Form(300),
    send_notification: bool = Form(False),
    audio_file_uk: UploadFile | None = File(default=None),
    audio_file_en: UploadFile | None = File(default=None),
    user: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> AudioPrayerOut:
    storage = MediaStorage()
    url_uk: str | None = None
    url_en: str | None = None

    if audio_file_uk and audio_file_uk.filename:
        url_uk = await storage.save_upload(audio_file_uk, "audio", ALLOWED_AUDIO_EXTS)
    if audio_file_en and audio_file_en.filename:
        url_en = await storage.save_upload(audio_file_en, "audio", ALLOWED_AUDIO_EXTS)

    # If only one language audio was uploaded, reuse it as fallback for the other language
    if url_uk and not url_en:
        url_en = url_uk
    elif url_en and not url_uk:
        url_uk = url_en

    item = AudioPrayer(
        category=category.strip().lower(),
        duration_sec=max(1, duration_sec),
        title_uk=title_uk.strip(),
        title_en=title_en.strip(),
        speaker_uk=speaker_uk.strip() or user.full_name,
        speaker_en=speaker_en.strip() or user.full_name,
        audio_url_uk=url_uk,
        audio_url_en=url_en,
        text_uk=text_uk,
        text_en=text_en,
    )
    db.add(item)

    if send_notification:
        devices_count = (await db.execute(select(func.count(DeviceToken.id)))).scalar() or 0
        db.add(
            NotificationLog(
                title_uk=f"Нове аудіо: {item.title_uk}",
                title_en=f"New Audio: {item.title_en}",
                body_uk="Додано новий запис у молитовнику Парафії Покрови.",
                body_en="A new recording is available in the Holy Protection Prayer Library.",
                target_topic="audio",
                sent_by=user.full_name,
                recipient_count=devices_count,
            )
        )

    await db.commit()
    await db.refresh(item)
    return _to_out(item)


@router.delete("/{audio_id}", status_code=status.HTTP_204_NO_CONTENT, response_class=Response)
async def delete_audio(
    audio_id: str,
    _: User = Depends(require_clergy),
    db: AsyncSession = Depends(get_db),
) -> Response:
    row = (await db.execute(select(AudioPrayer).where(AudioPrayer.id == audio_id))).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="Audio prayer not found")
    await db.delete(row)
    await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
