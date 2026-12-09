from __future__ import annotations

import math
import mimetypes
import re
import struct
import uuid
import wave
from pathlib import Path

from fastapi import HTTPException, UploadFile

from app.config import get_settings

ALLOWED_AUDIO_EXTS = {".mp3", ".m4a", ".wav", ".ogg", ".aac", ".flac"}
ALLOWED_DOC_EXTS = {".pdf"}


def sanitize_filename(filename: str) -> str:
    base = Path(filename or "upload").name
    clean = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return clean[:120] or "upload"


def validate_magic_bytes(ext: str, data: bytes) -> None:
    """Validate file magic headers to block disguised scripts/executables (OWASP File Upload)."""
    head = data[:16]
    if ext == ".pdf":
        if not head.startswith(b"%PDF-"):
            raise HTTPException(status_code=400, detail="Invalid PDF file signature")
        return

    if ext == ".wav":
        if not (head.startswith(b"RIFF") and head[8:12] == b"WAVE"):
            raise HTTPException(status_code=400, detail="Invalid WAV file signature")
        return

    if ext == ".mp3":
        if not (head.startswith(b"ID3") or (len(head) >= 2 and head[0] == 0xFF and (head[1] & 0xE0) == 0xE0)):
            raise HTTPException(status_code=400, detail="Invalid MP3 file signature")
        return

    if ext == ".m4a":
        if len(head) < 12 or head[4:8] != b"ftyp":
            raise HTTPException(status_code=400, detail="Invalid M4A/MP4 audio signature")
        return

    if ext == ".ogg":
        if not head.startswith(b"OggS"):
            raise HTTPException(status_code=400, detail="Invalid OGG file signature")
        return

    if ext == ".flac":
        if not head.startswith(b"fLaC"):
            raise HTTPException(status_code=400, detail="Invalid FLAC file signature")
        return

    if ext == ".aac":
        if not (len(head) >= 2 and head[0] == 0xFF and (head[1] & 0xF0) == 0xF0):
            raise HTTPException(status_code=400, detail="Invalid AAC file signature")
        return


class MediaStorage:
    """Unified media storage: local Podman volume by default, or S3 / MinIO / Cloudflare R2."""

    def __init__(self) -> None:
        self.settings = get_settings()

    def _s3_client(self):
        import boto3

        return boto3.client(
            "s3",
            endpoint_url=self.settings.s3_endpoint_url,
            aws_access_key_id=self.settings.s3_access_key,
            aws_secret_access_key=self.settings.s3_secret_key,
            region_name=self.settings.s3_region,
        )

    async def save_upload(self, upload: UploadFile, subfolder: str, allowed_exts: set[str]) -> str:
        original = sanitize_filename(upload.filename or "file.bin")
        ext = Path(original).suffix.lower()
        if ext not in allowed_exts:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file extension '{ext}'. Allowed: {', '.join(sorted(allowed_exts))}",
            )

        max_mb = self.settings.max_pdf_upload_mb if ext == ".pdf" else self.settings.max_audio_upload_mb
        max_bytes = max_mb * 1024 * 1024

        chunks: list[bytes] = []
        total = 0
        while True:
            chunk = await upload.read(1024 * 1024)
            if not chunk:
                break
            total += len(chunk)
            if total > max_bytes:
                raise HTTPException(
                    status_code=413,
                    detail=f"File too large. Maximum allowed size is {max_mb} MB.",
                )
            chunks.append(chunk)

        data = b"".join(chunks)
        if not data:
            raise HTTPException(status_code=400, detail="Uploaded file is empty")

        validate_magic_bytes(ext, data)

        object_key = f"{subfolder}/{uuid.uuid4().hex}{ext}"
        return self.save_bytes(object_key, data, upload.content_type)

    def save_bytes(self, object_key: str, data: bytes, content_type: str | None = None) -> str:
        if self.settings.storage_backend == "s3" and self.settings.s3_endpoint_url:
            client = self._s3_client()
            ct = content_type or mimetypes.guess_type(object_key)[0] or "application/octet-stream"
            client.put_object(
                Bucket=self.settings.s3_bucket,
                Key=object_key,
                Body=data,
                ContentType=ct,
            )
            if self.settings.s3_public_url:
                return f"{self.settings.s3_public_url.rstrip('/')}/{object_key}"
            return f"{self.settings.s3_endpoint_url.rstrip('/')}/{self.settings.s3_bucket}/{object_key}"

        dest = self.settings.media_path / object_key
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        prefix = self.settings.public_base_url.rstrip("/")
        return f"{prefix}/media/{object_key}" if prefix else f"/media/{object_key}"

    def resolve_local_file(self, object_key: str) -> Path:
        root = self.settings.media_path.resolve()
        candidate = (root / object_key).resolve()
        if not str(candidate).startswith(str(root)) or not candidate.is_file():
            raise HTTPException(status_code=404, detail="Media file not found")
        return candidate

    def ensure_sample_chime(self, filename: str, base_freq: float = 392.0, seconds: float = 4.0) -> str:
        """Create a gentle bell-like harmonic WAV sample for seeded prayers until real recordings are uploaded."""
        object_key = f"audio/{filename}"
        dest = self.settings.media_path / object_key
        if not dest.exists():
            dest.parent.mkdir(parents=True, exist_ok=True)
            sample_rate = 22050
            n_frames = int(sample_rate * seconds)
            frames = bytearray()
            for i in range(n_frames):
                t = i / sample_rate
                env = math.exp(-0.9 * t) * (1.0 - math.exp(-25.0 * t))
                val = (
                    0.55 * math.sin(2 * math.pi * base_freq * t)
                    + 0.25 * math.sin(2 * math.pi * base_freq * 1.5 * t)
                    + 0.15 * math.sin(2 * math.pi * base_freq * 2.0 * t)
                ) * env
                frames.extend(struct.pack("<h", int(max(-1.0, min(1.0, val)) * 22000)))
            with wave.open(str(dest), "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(sample_rate)
                wf.writeframes(bytes(frames))
        prefix = self.settings.public_base_url.rstrip("/")
        return f"{prefix}/media/{object_key}" if prefix else f"/media/{object_key}"
