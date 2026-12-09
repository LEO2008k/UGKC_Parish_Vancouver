from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Holy Protection UGCC Vancouver Parish API"
    environment: str = "development"  # development | production
    database_url: str = "sqlite+aiosqlite:///./parish.db"

    # Security & JWT
    jwt_secret: str = ""
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 8  # 8 hours (short-lived token with revocation via token_version)
    cookie_name: str = "ugcc_session"
    cookie_secure: bool = False  # Set true behind HTTPS / Cloudflare Tunnel
    enable_api_docs: bool = True

    # Rate limiting & lockout
    login_max_attempts: int = 5
    login_window_seconds: int = 900  # 15 minutes
    max_audio_upload_mb: int = 50
    max_pdf_upload_mb: int = 15

    # Media storage: "local" (Podman volume) or "s3" (MinIO / Cloudflare R2)
    storage_backend: str = "local"
    media_root: str = "/data/media"
    public_base_url: str = ""

    # Optional S3 / MinIO / Cloudflare R2 settings
    s3_endpoint_url: str | None = None
    s3_bucket: str = "ugcc-media"
    s3_access_key: str | None = None
    s3_secret_key: str | None = None
    s3_region: str = "auto"
    s3_public_url: str | None = None

    # Bootstrap clergy accounts (ONLY seeded when explicitly set via .env; never hardcoded in public repo)
    default_admin_email: str = ""
    default_admin_password: str = ""
    default_priest_email: str = ""
    default_priest_password: str = ""

    cors_origins: str = "http://192.168.4.10,http://localhost:3000,https://leo2008k.github.io"

    @property
    def media_path(self) -> Path:
        p = Path(self.media_root)
        p.mkdir(parents=True, exist_ok=True)
        return p


@lru_cache
def get_settings() -> Settings:
    return Settings()
