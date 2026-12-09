from __future__ import annotations

import mimetypes
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse

from app.config import get_settings
from app.database import AsyncSessionLocal, init_db
from app.routers import audio, auth, events, livestream, news, parish, readings
from app.security import SecurityHeadersMiddleware
from app.seed import seed_initial_data
from app.storage import MediaStorage


@asynccontextmanager
async def lifespan(_: FastAPI):
    await init_db()
    async with AsyncSessionLocal() as session:
        await seed_initial_data(session)
    yield


settings = get_settings()
app = FastAPI(
    title=settings.app_name,
    version="1.1.0",
    description="Hardened backend for Holy Protection UGCC Vancouver (Argon2id, HttpOnly JWT, OWASP Headers)",
    docs_url="/docs" if settings.enable_api_docs else None,
    redoc_url="/redoc" if settings.enable_api_docs else None,
    openapi_url="/openapi.json" if settings.enable_api_docs else None,
    lifespan=lifespan,
)

app.add_middleware(SecurityHeadersMiddleware)

origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Requested-With"],
)

app.include_router(auth.router)
app.include_router(audio.router)
app.include_router(readings.router)
app.include_router(events.router)
app.include_router(news.router)
app.include_router(livestream.router)
app.include_router(parish.router)


@app.get("/api/v1/health", tags=["system"])
async def health() -> dict:
    return {
        "status": "ok",
        "service": "ugcc-vancouver-backend",
        "security": "argon2id+owasp-headers",
        "storage_backend": settings.storage_backend,
    }


@app.get("/media/{object_key:path}", tags=["media"])
async def serve_media(object_key: str, request: Request):
    """Serve uploaded audio & PDF bulletins safely with HTTP Range support & strict sandboxing headers."""
    storage = MediaStorage()
    file_path = storage.resolve_local_file(object_key)
    file_size = file_path.stat().st_size
    content_type = mimetypes.guess_type(str(file_path))[0] or "application/octet-stream"

    safe_headers = {
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
    }

    range_header = request.headers.get("range")
    if not range_header:
        return FileResponse(path=file_path, media_type=content_type, headers=safe_headers)

    try:
        units, rng = range_header.split("=", 1)
        if units.strip().lower() != "bytes":
            raise ValueError("Unsupported range unit")
        start_s, end_s = rng.split("-", 1)
        start = int(start_s) if start_s else 0
        end = int(end_s) if end_s else file_size - 1
        end = min(end, file_size - 1)
        if start > end or start < 0:
            raise HTTPException(status_code=416, detail="Requested Range Not Satisfiable")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=416, detail="Invalid Range header")

    chunk_len = end - start + 1

    def iter_range():
        with file_path.open("rb") as f:
            f.seek(start)
            remaining = chunk_len
            while remaining > 0:
                data = f.read(min(65536, remaining))
                if not data:
                    break
                remaining -= len(data)
                yield data

    return StreamingResponse(
        iter_range(),
        status_code=206,
        media_type=content_type,
        headers={
            **safe_headers,
            "Content-Range": f"bytes {start}-{end}/{file_size}",
            "Content-Length": str(chunk_len),
        },
    )
