"""Application settings loaded from environment variables."""

from functools import lru_cache

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Settings are read from environment variables (or a .env file)."""

    app_name: str = "trustline"
    environment: str = "development"
    mongodb_uri: str = "mongodb://localhost:27017/trustline"
    secret_key: str = "change-me"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60
    backend_port: int = 8000
    frontend_port: int = 5173
    cors_origins: str = "http://localhost:5173"
    openai_api_key: str | None = None
    openai_whisper_model: str = "whisper-1"

    # TrustLine Colab Voice-Analysis API
    trustline_api_url: str | None = None
    trustline_health_url: str | None = None
    trustline_analyze_url: str | None = None
    trustline_api_key: str | None = None
    trustline_timeout_seconds: float = 120.0

    # Laya second-stage content/text risk analysis API
    laya_analyze_url: str | None = None
    laya_api_secret: str | None = None
    laya_timeout_seconds: float = 300.0

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8", "extra": "ignore"}


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
