from pathlib import Path
from pydantic_settings import BaseSettings

BASE_DIR = Path(__file__).resolve().parent.parent

class Settings(BaseSettings):
    app_name: str = "SchoolGuard"
    app_version: str = "1.0.0"
    debug: bool = True

    database_url: str
    secret_key: str
    super_admin_email: str
    super_admin_password: str
    telegram_bot_token: str
    telegram_channel_id: str = ""

    model_config = {
        "env_file": str(BASE_DIR / ".env"),
        "env_file_encoding": "utf-8",
        "extra": "ignore"
    }

settings = Settings()
