from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings

BASE_DIR = Path(__file__).resolve().parent.parent   # .../backend
ROOT_DIR = BASE_DIR.parent                          # .../AI_SchoolGuard


class Settings(BaseSettings):
    app_name: str = "SchoolGuard"
    app_version: str = "1.0.0"
    debug: bool = False

    # Majburiy: .env da bo'lishi shart
    database_url: str
    secret_key: str
    super_admin_email: str
    super_admin_password: str
    telegram_bot_token: str
    telegram_channel_id: str = ""

    # Kamera
    ezviz_rtsp_url: str = ""
    match_threshold: float = 0.45
    cooldown_sec: int = 30

    # Tarmoq
    api_base_url: str = "http://localhost:8000"
    cors_origins: str = "http://localhost:3000"

    # Yo'llar: .env da berilmasa, loyiha papkasiga nisbatan olinadi
    static_dir: Path = BASE_DIR / "static"
    ai_photos_dir: Path = ROOT_DIR / "AI_school" / "photos"
    ai_school_db: Path = ROOT_DIR / "AI_school" / "school.db"
    backend_db_path: Path = BASE_DIR / "schoolguard.db"
    students_json: Path = BASE_DIR / "students_data.json"
    results_dir: Path = BASE_DIR / "camera_results"

    model_config = {
        "env_file": str(BASE_DIR / ".env"),
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()

for _d in (settings.static_dir, settings.ai_photos_dir, settings.results_dir):
    _d.mkdir(parents=True, exist_ok=True)
