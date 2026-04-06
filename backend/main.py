from fastapi import FastAPI, WebSocket
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from core.config import settings
from core.database import engine, Base
import models
from typing import List

Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.app_name, version=settings.app_version, docs_url="/docs")

app.mount("/static", StaticFiles(directory="/home/uzb/schoolguard/backend/static"), name="static")
app.mount("/ai-photos", StaticFiles(directory="/home/uzb/schoolguard/AI_school/photos"), name="ai-photos")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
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
async def notify(request: dict):
    await notification_manager.broadcast(request)
    return {"ok": True}

from api.auth import router as auth_router
from api.schools import router as schools_router
from api.students import router as students_router
from api.attendance import router as attendance_router
from api.camera import router as camera_router
from api.school_detail import router as school_detail_router

app.include_router(auth_router)
app.include_router(schools_router)
app.include_router(students_router)
app.include_router(attendance_router)
app.include_router(camera_router)
app.include_router(school_detail_router)

def run_bot_process():
    from bot.telegram_bot import run_bot
    run_bot()

@app.on_event("startup")
async def startup():
    import os
    if os.environ.get("RUN_MAIN") != "true":
        return
    from multiprocessing import Process
    bot_process = Process(target=run_bot_process, daemon=True)
    bot_process.start()
    print("✅ Telegram bot ishga tushdi...")

@app.get("/")
def root():
    return {"system": settings.app_name, "version": settings.app_version, "status": "✅ Ishlamoqda"}

@app.get("/health")
def health_check():
    return {"status": "healthy"}
