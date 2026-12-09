from __future__ import annotations

from datetime import date, datetime
from pydantic import BaseModel, Field


class BilingualText(BaseModel):
    uk: str
    en: str


class BilingualOptionalUrl(BaseModel):
    uk: str | None = None
    en: str | None = None


class LoginRequest(BaseModel):
    login: str | None = None
    email: str | None = None
    username: str | None = None
    password: str

    def identifier(self) -> str:
        val = (self.login or self.username or self.email or "").strip().lower()
        return val


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=64, pattern="^[A-Za-z0-9_.-]+$")
    email: str
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=10, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=10, max_length=128)


class UserPublic(BaseModel):
    id: str
    username: str
    email: str
    full_name: str
    role: str


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=64, pattern="^[A-Za-z0-9_.-]+$")
    email: str
    full_name: str
    password: str = Field(min_length=10, max_length=128)
    role: str = Field(default="priest", pattern="^(admin|priest|member)$")


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class AudioPrayerOut(BaseModel):
    id: str
    category: str
    duration_sec: int
    title: BilingualText
    speaker: BilingualText
    audio_url: BilingualOptionalUrl
    text: BilingualText
    updated_at: datetime


class DailyReadingOut(BaseModel):
    id: str
    reading_date: date
    feast: BilingualText
    fast_level: str
    epistle_ref: BilingualText
    gospel_ref: BilingualText
    reflection: BilingualText
    audio_reflection_url: str | None = None


class DailyReadingCreate(BaseModel):
    reading_date: date
    feast_uk: str
    feast_en: str
    fast_level: str = Field(default="none", pattern="^(none|no_meat|strict)$")
    epistle_uk: str
    epistle_en: str
    gospel_uk: str
    gospel_en: str
    reflection_uk: str = ""
    reflection_en: str = ""
    audio_reflection_url: str | None = None


class ParishEventOut(BaseModel):
    id: str
    title: BilingualText
    description: BilingualText
    start_time: datetime
    end_time: datetime | None = None
    category: str
    liturgical_language: str
    location: str
    is_feast: bool


class ParishEventCreate(BaseModel):
    title_uk: str
    title_en: str
    description_uk: str = ""
    description_en: str = ""
    start_time: datetime
    end_time: datetime | None = None
    category: str = "liturgy"
    liturgical_language: str = "UKR / ENG"
    location: str = "Holy Protection UGCC, 550 W 14th Ave, Vancouver, BC"
    is_feast: bool = False


class NewsPostOut(BaseModel):
    id: str
    title: BilingualText
    body: BilingualText
    category: str
    pinned: bool
    pdf_url: str | None = None
    author_name: str
    created_at: datetime


class LivestreamArchiveItemOut(BaseModel):
    id: str
    title: BilingualText
    youtube_url: str
    youtube_embed_id: str | None = None
    recorded_at: datetime


class LivestreamStateOut(BaseModel):
    is_live: bool
    youtube_url: str
    youtube_embed_id: str | None = None
    channel_url: str
    title: BilingualText
    updated_at: datetime
    archive: list[LivestreamArchiveItemOut] = []


class LivestreamUpdate(BaseModel):
    is_live: bool | None = None
    youtube_url: str | None = None
    channel_url: str | None = None
    title_uk: str | None = None
    title_en: str | None = None
    send_notification: bool = False


class LivestreamArchiveCreate(BaseModel):
    title_uk: str
    title_en: str
    youtube_url: str
    recorded_at: datetime | None = None


class DeviceRegistration(BaseModel):
    platform: str = Field(pattern="^(ios|android|web)$")
    token: str = Field(min_length=4, max_length=512)
    language: str = Field(default="uk", pattern="^(uk|en)$")


class NotificationBroadcast(BaseModel):
    title_uk: str
    title_en: str
    body_uk: str = ""
    body_en: str = ""
    target_topic: str = "all"


class NotificationLogOut(BaseModel):
    id: str
    title: BilingualText
    body: BilingualText
    target_topic: str
    sent_by: str
    recipient_count: int
    created_at: datetime
