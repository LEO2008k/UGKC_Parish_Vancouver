from __future__ import annotations

import os
import tempfile
from pathlib import Path

os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{Path(tempfile.mkdtemp()) / 'test.db'}"
os.environ["MEDIA_ROOT"] = tempfile.mkdtemp()
os.environ["JWT_SECRET"] = "test-only-random-jwt-secret-key-at-least-32-chars-long"
os.environ["DEFAULT_ADMIN_EMAIL"] = "admin@test.local"
os.environ["DEFAULT_ADMIN_PASSWORD"] = "TestAdminPass2026!"
os.environ["DEFAULT_PRIEST_EMAIL"] = "priest@test.local"
os.environ["DEFAULT_PRIEST_PASSWORD"] = "TestPriestPass2026!"

from fastapi.testclient import TestClient  # noqa: E402
from app.auth import hash_password, verify_password  # noqa: E402
from app.main import app  # noqa: E402


def test_argon2id_hashing() -> None:
    hashed = hash_password("StrongParishPass2026!")
    assert hashed.startswith("$argon2id$")
    assert verify_password("StrongParishPass2026!", hashed)
    assert not verify_password("WrongPassword2026!", hashed)


def test_full_security_and_parish_lifecycle() -> None:
    with TestClient(app) as client:
        # 1. Health & OWASP Security Headers
        h = client.get("/api/v1/health")
        assert h.status_code == 200
        assert h.headers.get("x-content-type-options") == "nosniff"
        assert h.headers.get("x-frame-options") == "DENY"

        # 2. Clergy login sets HttpOnly cookie & returns JWT
        login = client.post(
            "/api/v1/auth/login",
            json={"login": "priest", "password": "TestPriestPass2026!"},
        )
        assert login.status_code == 200
        assert "ugcc_session" in login.cookies
        token = login.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 3. Reject disguised malicious file with fake .pdf extension (magic byte check)
        bad_pdf = client.post(
            "/api/v1/news",
            headers=headers,
            data={
                "title_uk": "Тест",
                "title_en": "Test",
                "body_uk": "Текст",
                "body_en": "Body",
            },
            files={"pdf_file": ("evil.pdf", b"<script>alert(1)</script>", "application/pdf")},
        )
        assert bad_pdf.status_code == 400

        # 4. Accept valid MP3 upload (ID3 magic bytes) & verify Range + sandbox headers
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
            files={"audio_file_uk": ("homily.mp3", b"ID3\x03\x00\x00\x00\x00\x00\x00fakeaudio", "audio/mpeg")},
        )
        assert audio_upload.status_code == 201
        created_audio = audio_upload.json()
        media_resp = client.get(created_audio["audio_url"]["uk"], headers={"Range": "bytes=0-2"})
        assert media_resp.status_code == 206
        assert media_resp.content == b"ID3"
        assert media_resp.headers.get("content-security-policy") == "default-src 'none'; sandbox"

        # 5. Brute-force account lockout after 5 failed attempts
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "username": "lockout_user",
                "email": "lockout@test.local",
                "full_name": "Lockout Test",
                "password": "ValidUserPass2026!",
            },
        )
        assert reg.status_code == 201
        for _ in range(5):
            r = client.post("/api/v1/auth/login", json={"login": "lockout_user", "password": "WrongPassword99!"})
            assert r.status_code == 401
        locked = client.post("/api/v1/auth/login", json={"login": "lockout_user", "password": "ValidUserPass2026!"})
        assert locked.status_code == 429

        # 6. Logout revokes token immediately (token_version incremented)
        out = client.post("/api/v1/auth/logout", headers=headers)
        assert out.status_code == 200
        assert client.get("/api/v1/auth/me", headers=headers).status_code == 401
