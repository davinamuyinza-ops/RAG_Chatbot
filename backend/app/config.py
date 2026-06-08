"""Application settings loaded from environment variables.

Uses pydantic-settings so values come from the process environment or a local
`.env` file (see `.env.example`). Only Phase 0 settings are wired up here;
OpenAI/Supabase settings will be added in later phases.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Comma-separated list of origins allowed to call this API (CORS).
    # Example: "http://localhost:5173,https://my-app.vercel.app"
    ALLOWED_ORIGINS: str = "http://localhost:5173"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        # Ignore any extra keys in .env (e.g. future OpenAI/Supabase vars)
        # so Phase 0 doesn't break when the full .env.example is filled in.
        extra="ignore",
    )

    @property
    def allowed_origins_list(self) -> list[str]:
        """ALLOWED_ORIGINS parsed into a clean list of origin strings."""
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",") if origin.strip()]


settings = Settings()
