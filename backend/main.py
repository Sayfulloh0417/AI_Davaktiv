# GPU: pip orqali o'rnatilgan CUDA/cuDNN kutubxonalarini insightface'dan OLDIN yuklaymiz
try:
    import onnxruntime as _ort
    _ort.preload_dlls()
    print("ONNX providerlar:", _ort.get_available_providers(), flush=True)
except Exception as _e:
    print("preload_dlls xatosi:", _e, flush=True)

import secrets
from fastapi import FastAPI, WebSocket, Header, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from core.config import settings, INTERNAL_TOKEN
from core.database import engine, Base
import models
from typing import List

Base.metadata.create_all(bind=engine)


def _add_missing_columns():
    """Yangi ustunlarni eski bazaga qo'shadi (create_all mavjud jadvalni o'zgartirmaydi)."""
    from sqlalchemy import inspect, text
    wanted = {"employees": {"department": "VARCHAR(120)"}}
    insp = inspect(engine)
    with engine.begin() as conn:
        for table, cols in wanted.items():
            if not insp.has_table(table):
                continue
            have = {c["name"] for c in insp.get_columns(table)}
            for name, ddl in cols.items():
                if name not in have:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {name} {ddl}"))
                    print(f"Bazaga ustun qo'shildi: {table}.{name}", flush=True)


_add_missing_columns()

app = FastAPI(title=settings.app_name, version=settings.app_version, docs_url="/docs")

app.mount("/static", StaticFiles(directory=str(settings.static_dir)), name="static")
app.mount("/ai-photos", StaticFiles(directory=str(settings.ai_photos_dir)), name="ai-photos")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|100\.\d+\.\d+\.\d+)(:\d+)?",
    allow_methods=["*"],
    allow_headers=["*"],
)

class NotificationManager:
    def __init__(self):
        self.connections: List[WebSocket] = []

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self.connections.append(ws)

    def disconnect(self, ws: WebSocket):
        if ws in self.connections:
            self.connections.remove(ws)

    async def broadcast(self, message: dict):
        dead = []
        for ws in self.connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)

notification_manager = NotificationManager()

@app.websocket("/ws/notifications")
async def notifications_ws(websocket: WebSocket):
    await notification_manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except Exception:
        notification_manager.disconnect(websocket)

@app.post("/api/notify")
async def notify(request: dict, x_internal_token: str = Header("")):
    # Faqat backendning o'zi (kamera oqimi) chaqira oladi: tashqaridan soxta xabar yuborib bo'lmaydi
    if not secrets.compare_digest(x_internal_token, INTERNAL_TOKEN):
        raise HTTPException(403, "Ruxsat yo'q")
    await notification_manager.broadcast(request)
    return {"ok": True}

from api.auth import router as auth_router
from api.camera import router as camera_router
from api.employees import router as employees_router
from api.attendance import router as attendance_router
from api.agent import router as agent_router

app.include_router(auth_router)
app.include_router(camera_router)
app.include_router(employees_router)
app.include_router(attendance_router)
app.include_router(agent_router)

@app.on_event("startup")
async def start_cams():
    import os, asyncio
    from api import camera
    camera._main_loop = asyncio.get_event_loop()
    from services import agent_jobs
    agent_jobs.start()
    if os.getenv("AUTO_START_CAMERAS", "1") != "1":
        return
    asyncio.get_event_loop().run_in_executor(None, camera.start_cameras)

@app.get("/")
def root():
    return {"system": settings.app_name, "version": settings.app_version, "status": "✅ Ishlamoqda"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}
