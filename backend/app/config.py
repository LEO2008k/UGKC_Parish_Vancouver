from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Holy Protection UGCC Vancouver Parish API"
    database_url: str = "sqlite+aiosqlite:///./parish.db"
    jwt_secret: str = "change-me-in-production-ugcc-vancouver-2026"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24 * 7  # 7 days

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

    # Default clergy accounts seeded on first boot
    default_admin_email: str = "admin@ugccvancouver.ca"
    default_admin_password: str = "PokrovaAdmin2026!"
    default_priest_email: str = "priest@ugccvancouver.ca"
    default_priest_password: str = "PokrovaPriest2026!"

    cors_origins: str = "*"

    @property
    def media_path(self) -> Path:
        p = Path(self.media_root)
        p.mkdir(parents=True, exist_ok=True)
        return p


@lru_cache
def get_settings() -> Settings:
    return Settings()
