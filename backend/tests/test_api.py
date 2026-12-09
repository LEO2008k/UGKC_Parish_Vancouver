from __future__ import annotations

import os
import tempfile
from pathlib import Path

os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{Path(tempfile.mkdtemp()) / 'test.db'}"
os.environ["MEDIA_ROOT"] = tempfile.mkdtemp()

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402


def test_full_parish_api_lifecycle() -> None:
    with TestClient(app) as client:
        # 1. Health & seeded reads
        assert client.get("/api/v1/health").status_code == 200
        prayers = client.get("/api/v1/audio").json()
        assert len(prayers) >= 5
        assert client.get("/api/v1/daily-readings/today").status_code == 200

        events = client.get("/api/v1/events").json()
        assert len(events) >= 6
        ics_resp = client.get(f"/api/v1/events/{events[0]['id']}/ics")
        assert ics_resp.status_code == 200
        assert "BEGIN:VCALENDAR" in ics_resp.text

        # 2. Clergy login by username (логін + пароль)
        login = client.post(
            "/api/v1/auth/login",
            json={"login": "priest", "password": "PokrovaPriest2026!"},
        )
        assert login.status_code == 200
        token = login.json()["access_token"]
        assert login.json()["user"]["username"] == "priest"
        headers = {"Authorization": f"Bearer {token}"}

        # Also test parishioner self-registration + login
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "username": "ivan_vancouver",
                "email": "ivan@example.com",
                "full_name": "Іван Коваль",
                "password": "MyPassword123!",
            },
        )
        assert reg.status_code == 201
        assert reg.json()["user"]["role"] == "member"

        # 3. Upload audio prayer from admin
        audio_upload = client.post(
            "/api/v1/audio",
            headers=headers,
            data={
                "category": "sermon",
                "title_uk": "Проповідь на Різдво",
                "title_en": "Christmas Homily",
                "text_uk": "Христос Рождається!",
                "text_en": "Christ is Born!",
                "duration_sec": "180",
                "send_notification": "true",
            },
            files={"audio_file_uk": ("homily.mp3", b"ID3-fake-mp3-content", "audio/mpeg")},
        )
        assert audio_upload.status_code == 201
        created_audio = audio_upload.json()
        assert created_audio["audio_url"]["uk"].startswith("/media/audio/")

        # Range request on uploaded audio
        media_resp = client.get(created_audio["audio_url"]["uk"], headers={"Range": "bytes=0-3"})
        assert media_resp.status_code == 206
        assert media_resp.content == b"ID3-"

        # 4. Toggle YouTube livestream Live Now
        live_resp = client.put(
            "/api/v1/livestream",
            headers=headers,
            json={
                "is_live": True,
                "youtube_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                "title_uk": "Святкова Літургія Наживо",
                "title_en": "Festive Liturgy Live",
                "send_notification": True,
            },
        )
        assert live_resp.status_code == 200
        assert live_resp.json()["is_live"] is True
        assert live_resp.json()["youtube_embed_id"] == "dQw4w9WgXcQ"
