import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    database_url: str
    migration_database_url: str
    auth_token_secret: str
    google_client_id: str | None
    tutor_base_url: str | None
    tutor_api_key: str | None
    tutor_model: str | None
    cors_origins: tuple[str, ...]
    environment: str

    @classmethod
    def from_env(cls) -> "Settings":
        origins = os.getenv(
            "CORS_ORIGINS",
            "http://localhost:4173,http://127.0.0.1:4173",
        )
        return cls(
            database_url=os.getenv(
                "DATABASE_URL",
                "postgresql+psycopg://sankalp_app:change-this@localhost:5432/sankalp",
            ),
            migration_database_url=os.getenv("MIGRATION_DATABASE_URL") or os.getenv(
                "DATABASE_URL",
                "postgresql+psycopg://sankalp_admin:change-this@localhost:5432/sankalp",
            ),
            auth_token_secret=os.getenv("AUTH_TOKEN_SECRET", ""),
            google_client_id=os.getenv("GOOGLE_CLIENT_ID") or None,
            tutor_base_url=os.getenv("TUTOR_BASE_URL") or None,
            tutor_api_key=os.getenv("TUTOR_API_KEY") or None,
            tutor_model=os.getenv("TUTOR_MODEL") or None,
            cors_origins=tuple(origin.strip() for origin in origins.split(",") if origin.strip()),
            environment=os.getenv("ENVIRONMENT", "development"),
        )

    def validate(self) -> None:
        if len(self.auth_token_secret.encode("utf-8")) < 32:
            raise RuntimeError("AUTH_TOKEN_SECRET must contain at least 32 bytes")
        if self.environment == "production" and "*" in self.cors_origins:
            raise RuntimeError("Wildcard CORS is not allowed in production")


settings = Settings.from_env()
