from __future__ import annotations

import uuid
from datetime import date, datetime, timezone
from sqlalchemy import Boolean, Date, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    username: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="member")  # admin | priest | member
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    token_version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    failed_login_attempts: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class AudioPrayer(Base):
    __tablename__ = "audio_prayers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    category: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    duration_sec: Mapped[int] = mapped_column(Integer, default=300, nullable=False)
    title_uk: Mapped[str] = mapped_column(String(255), nullable=False)
    title_en: Mapped[str] = mapped_column(String(255), nullable=False)
    speaker_uk: Mapped[str] = mapped_column(String(255), default="Отець настоятель", nullable=False)
    speaker_en: Mapped[str] = mapped_column(String(255), default="Parish Pastor", nullable=False)
    audio_url_uk: Mapped[str | None] = mapped_column(String(512), nullable=True)
    audio_url_en: Mapped[str | None] = mapped_column(String(512), nullable=True)
    text_uk: Mapped[str] = mapped_column(Text, default="", nullable=False)
    text_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class DailyReading(Base):
    __tablename__ = "daily_readings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    reading_date: Mapped[date] = mapped_column(Date, unique=True, index=True, nullable=False)
    feast_uk: Mapped[str] = mapped_column(String(255), nullable=False)
    feast_en: Mapped[str] = mapped_column(String(255), nullable=False)
    fast_level: Mapped[str] = mapped_column(String(32), default="none", nullable=False)  # none | no_meat | strict
    epistle_uk: Mapped[str] = mapped_column(String(255), nullable=False)
    epistle_en: Mapped[str] = mapped_column(String(255), nullable=False)
    gospel_uk: Mapped[str] = mapped_column(String(255), nullable=False)
    gospel_en: Mapped[str] = mapped_column(String(255), nullable=False)
    reflection_uk: Mapped[str] = mapped_column(Text, default="", nullable=False)
    reflection_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    audio_reflection_url: Mapped[str | None] = mapped_column(String(512), nullable=True)


class ParishEvent(Base):
    __tablename__ = "parish_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    title_uk: Mapped[str] = mapped_column(String(255), nullable=False)
    title_en: Mapped[str] = mapped_column(String(255), nullable=False)
    description_uk: Mapped[str] = mapped_column(Text, default="", nullable=False)
    description_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    start_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False)
    end_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    category: Mapped[str] = mapped_column(String(40), default="liturgy", nullable=False)
    liturgical_language: Mapped[str] = mapped_column(String(64), default="UKR / ENG", nullable=False)
    location: Mapped[str] = mapped_column(
        String(255),
        default="Holy Eucharist Ukrainian Catholic Cathedral, 501 4th Ave, New Westminster, BC",
        nullable=False,
    )
    is_feast: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)


class NewsPost(Base):
    __tablename__ = "news_posts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    title_uk: Mapped[str] = mapped_column(String(255), nullable=False)
    title_en: Mapped[str] = mapped_column(String(255), nullable=False)
    body_uk: Mapped[str] = mapped_column(Text, nullable=False)
    body_en: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(40), default="announcement", nullable=False)
    pinned: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    pdf_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    author_name: Mapped[str] = mapped_column(String(120), default="Канцелярія парафії", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True, nullable=False)


class LivestreamConfig(Base):
    __tablename__ = "livestream_config"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    is_live: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    youtube_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    channel_url: Mapped[str] = mapped_column(
        String(512),
        default="https://www.youtube.com/@HolyEucharistCathedral/streams",
        nullable=False,
    )
    title_uk: Mapped[str] = mapped_column(
        String(255),
        default="Божественна Літургія — Собор Пресвятої Євхаристії УГКЦ (Нью-Вестмінстер)",
        nullable=False,
    )
    title_en: Mapped[str] = mapped_column(
        String(255),
        default="Divine Liturgy — Holy Eucharist Ukrainian Catholic Cathedral (New Westminster)",
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class LivestreamArchive(Base):
    __tablename__ = "livestream_archive"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    title_uk: Mapped[str] = mapped_column(String(255), nullable=False)
    title_en: Mapped[str] = mapped_column(String(255), nullable=False)
    youtube_url: Mapped[str] = mapped_column(String(512), nullable=False)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True, nullable=False)


class DeviceToken(Base):
    __tablename__ = "device_tokens"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    platform: Mapped[str] = mapped_column(String(20), nullable=False)  # ios | android | web
    token: Mapped[str] = mapped_column(String(512), unique=True, nullable=False)
    language: Mapped[str] = mapped_column(String(8), default="uk", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class NotificationLog(Base):
    __tablename__ = "notification_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    title_uk: Mapped[str] = mapped_column(String(255), nullable=False)
    title_en: Mapped[str] = mapped_column(String(255), nullable=False)
    body_uk: Mapped[str] = mapped_column(Text, default="", nullable=False)
    body_en: Mapped[str] = mapped_column(Text, default="", nullable=False)
    target_topic: Mapped[str] = mapped_column(String(64), default="all", nullable=False)
    sent_by: Mapped[str] = mapped_column(String(120), default="system", nullable=False)
    recipient_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
