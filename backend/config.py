import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    """Application settings loaded from environment variables."""

    RESEND_API_KEY: str = os.getenv("RESEND_API_KEY", "").strip()
    RESEND_FROM_EMAIL: str = (
        os.getenv("RESEND_FROM_EMAIL", "skyB <onboarding@resend.dev>").strip()
        or "skyB <onboarding@resend.dev>"
    )


settings = Settings()
