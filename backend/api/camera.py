# camera.py — DavAktiv_AI: kirish/chiqish kameralari, yuz tanish va davomat yozish
import asyncio
import base64
import io
import json
import logging
import os
import sqlite3
import threading
import time
from datetime import datetime
from pathlib import Path

import cv2
import numpy as np
import requests
from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, Response, WebSocket, WebSocketDisconnect

from core.config import settings
from core.dependencies import get_current_user
from core.i18n import tr, bot_lang, get_lang
from api.face_recognition import onnx_providers

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/camera", tags=["Kamera"])

# ── Sozlamalar ────────────────────────────────────────────────────────────────
CAM_IN_SOURCE = settings.camera_in_rtsp                   # KELDI kamera
if os.getenv("CAMERA_IN_SOURCE", "").lower() == "webcam":
    CAM_IN_SOURCE = int(os.getenv("WEBCAM_INDEX", "0"))   # test: kompyuter webcami
CAM_OUT_SOURCE = settings.camera_out_rtsp                  # KETDI kamera

DB_PATH          = settings.backend_db_path
MATCH_THRESHOLD  = settings.match_threshold
ORG_NAME         = settings.app_name
COOLDOWN_SEC     = 180   # bir xodim bitta kamerada 3 daqiqada bir marta qayd etiladi
LOG_COOLDOWN_SEC = 180   # bazada ham shu yo'nalishda 3 daqiqa takrorlanmaydi


# ── Kamera holati ─────────────────────────────────────────────────────────────
class _Camera:
    def __init__(self, cam_id, label, direction, source):
        self.id = cam_id
        self.label = label
        self.direction = direction        # "entry" yoki "exit"
        self.source = source
        self.frame = None
        self.lock = threading.Lock()
        self.faces = []
        self.faces_lock = threading.Lock()
        self.pending = []                 # tasdiqlanishini kutayotgan noma'lum yuzlar
        self.recent_known = []            # [(vaqt, box)] oxirgi tanilgan yuzlar


CAMS = {
    "cam_in":  _Camera("cam_in",  "cam_in (keldi)",  "entry", CAM_IN_SOURCE),
    "cam_out": _Camera("cam_out", "cam_out (ketdi)", "exit",  CAM_OUT_SOURCE),
}

_is_running = False
_last_logged = {}
_main_loop: asyncio.AbstractEventLoop = None   # FastAPI event loop (main.py o'rnatadi)

# ── Xodimlar embedding indeksi: (protos [N,512], meta [(id, ism, lavozim)]) ──
_index = (None, [])


def _l2(x):
    x = np.asarray(x, dtype=np.float32)
    return x / (np.linalg.norm(x) + 1e-9)


def reload_embeddings() -> int:
    """davaktiv.db dan barcha faol xodimlar embeddingini xotiraga yuklaydi."""
    global _index
    conn = sqlite3.connect(str(DB_PATH))
    try:
        rows = conn.execute("""
            SELECT e.id, e.full_name, e.position, f.embedding
            FROM face_embeddings f
            JOIN employees e ON e.id = f.employee_id
            WHERE e.is_active = 1
        """).fetchall()
    finally:
        conn.close()

    if not rows:
        _index = (None, [])
        print("⚠️ Embedding yo'q! Xodim rasmini yuklang.", flush=True)
        return 0

    by_emp, info = {}, {}
    for emp_id, name, position, blob in rows:
        by_emp.setdefault(emp_id, []).append(_l2(np.frombuffer(blob, dtype=np.float32)))
        info[emp_id] = (name, position or "")

    protos, meta = [], []
    for emp_id in sorted(by_emp):
        protos.append(_l2(np.stack(by_emp[emp_id]).mean(axis=0)))
        meta.append((emp_id, info[emp_id][0], info[emp_id][1]))

    _index = (np.stack(protos).astype(np.float32), meta)
    print(f"✅ {len(meta)} ta xodim embeddingi yuklandi", flush=True)
    return len(meta)


_load_embeddings = reload_embeddings   # eski nom bilan chaqiruvlar uchun


def _match(emb):
    protos, meta = _index
    if protos is None or not meta:
        return False, None, "Unknown", "", 0.0
    sims = protos @ _l2(emb)
    idx = int(np.argmax(sims))
    sim = float(sims[idx])
    emp_id, name, position = meta[idx]
    if sim >= MATCH_THRESHOLD:
        return True, emp_id, name, position, sim
    return False, None, "Unknown", "", sim


def _should_log(key):
    now = time.time()
    if now - _last_logged.get(key, 0) >= COOLDOWN_SEC:
        _last_logged[key] = now
        return True
    return False


# ── Noma'lum shaxslarni takrorlamaslik (embedding kesh) ──────────────────────
_unknown_cache = {"cam_in": [], "cam_out": []}
_unknown_cache_lock = threading.Lock()
UNKNOWN_SIM_THRESH = 0.25
UNKNOWN_CACHE_TTL = 180


def _is_new_unknown(emb, camera_id):
    emb = _l2(emb)
    now = time.time()
    with _unknown_cache_lock:
        cache = [c for c in _unknown_cache[camera_id] if now - c["first_seen"] < UNKNOWN_CACHE_TTL]
        _unknown_cache[camera_id] = cache
        for c in cache:
            if float(np.dot(c["emb"], emb)) >= UNKNOWN_SIM_THRESH:
                return False
        cache.append({"emb": emb, "first_seen": now})
        return True


# ── Frontend ga xabar (WebSocket notify) ─────────────────────────────────────
def _notify_frontend(payload: dict):
    if _main_loop is None:
        return
    try:
        asyncio.run_coroutine_threadsafe(_post_notify(payload), _main_loop)
    except Exception as e:
        logger.error(f"Notify xatosi: {e}")


async def _post_notify(payload: dict):
    try:
        import httpx
        async with httpx.AsyncClient() as client:
            await client.post(f"{settings.api_base_url}/api/notify", json=payload, timeout=2)
    except Exception as e:
        logger.error(f"POST notify xatosi: {e}")


# ── Telegram kanal ───────────────────────────────────────────────────────────
def _merge_photos(face_b64: str, db_b64: str) -> bytes:
    try:
        from PIL import Image
        target_h = 400
        imgs = []
        for b64 in (face_b64, db_b64):
            if b64:
                img = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
                img = img.resize((int(img.width * target_h / img.height), target_h), Image.LANCZOS)
                imgs.append(img)
        if not imgs:
            return b""
        merged = Image.new("RGB", (sum(i.width for i in imgs), target_h), (30, 30, 30))
        x = 0
        for i in imgs:
            merged.paste(i, (x, 0))
            x += i.width
        buf = io.BytesIO()
        merged.save(buf, format="JPEG", quality=90)
        return buf.getvalue()
    except Exception as e:
        print(f"⚠️ Rasm birlashtirish xatosi: {e}", flush=True)
        return b""


def _send_telegram_known(employee_id, name, position, direction, face_b64="", confidence=0.0):
    token = settings.telegram_bot_token
    chat_id = settings.telegram_channel_id
    if not token or not chat_id:
        return
    try:
        conn = sqlite3.connect(str(DB_PATH))
        try:
            row = conn.execute(
                "SELECT full_name, position, photo_path FROM employees WHERE id = ?", (employee_id,)
            ).fetchone()
        finally:
            conn.close()

        full_name  = row[0] if row else name
        position   = (row[1] if row else position) or "—"
        photo_path = row[2] if row else None

        L = bot_lang()
        emoji  = "✅" if direction == "entry" else "🏠"
        action = tr("tg_arrived", L) if direction == "entry" else tr("tg_left", L)
        msg = (
            f"{emoji} <b>{full_name}</b> {action}\n"
            f"🏢 {tr('tg_org', L)}: {ORG_NAME}\n"
            f"💼 {tr('tg_position', L)}: {position}\n"
            f"🕐 {tr('tg_time', L)}: {datetime.now().strftime('%H:%M')}\n"
            f"🎯 {tr('tg_accuracy', L)}: {confidence * 100:.1f}%"
        )

        db_photo_b64 = ""
        if photo_path:
            p = settings.ai_photos_dir / photo_path.split("/")[-1]
            if p.exists():
                db_photo_b64 = base64.b64encode(p.read_bytes()).decode()

        photo = _merge_photos(face_b64, db_photo_b64)
        if photo:
            requests.post(
                f"https://api.telegram.org/bot{token}/sendPhoto",
                data={"chat_id": chat_id, "caption": msg, "parse_mode": "HTML"},
                files={"photo": ("davomat.jpg", photo, "image/jpeg")},
                timeout=15,
            )
        else:
            requests.post(
                f"https://api.telegram.org/bot{token}/sendMessage",
                json={"chat_id": chat_id, "text": msg, "parse_mode": "HTML"},
                timeout=10,
            )
        print(f"✅ Telegram: {full_name} - {action}", flush=True)
    except Exception as e:
        print(f"❌ Telegram xatosi: {e}", flush=True)


_last_unknown_tg = {}
_last_unknown_tg_time = 0.0
_unknown_tg_lock = threading.Lock()


def _send_telegram_unknown(direction, face_b64="", confidence=0.0, camera_id=None):
    token = settings.telegram_bot_token
    chat_id = settings.telegram_channel_id
    if not token or not chat_id:
        return
    import time as _t
    global _last_unknown_tg_time
    with _unknown_tg_lock:                       # begonalar xabari ketma-ket, tashlab yuborilmaydi
        wait = 1.5 - (_t.time() - _last_unknown_tg_time)
        if wait > 0:
            _t.sleep(wait)
        _last_unknown_tg_time = _t.time()
    try:
        L = bot_lang()
        action = tr("tg_arrived", L) if direction == "entry" else tr("tg_left", L)
        msg = (
            f"🚫 <b>{tr('unknown', L)}</b> {action}\n"
            f"🏢 {tr('tg_org', L)}: {ORG_NAME}\n"
            f"🕐 {tr('tg_time', L)}: {datetime.now().strftime('%H:%M')}\n"
            f"🎯 {tr('tg_accuracy', L)}: {confidence * 100:.1f}%"
        )
        photo = base64.b64decode(face_b64) if face_b64 else b""
        if photo:
            requests.post(
                f"https://api.telegram.org/bot{token}/sendPhoto",
                data={"chat_id": chat_id, "caption": msg, "parse_mode": "HTML"},
                files={"photo": ("unknown.jpg", photo, "image/jpeg")},
                timeout=15,
            )
        else:
            requests.post(
                f"https://api.telegram.org/bot{token}/sendMessage",
                json={"chat_id": chat_id, "text": msg, "parse_mode": "HTML"},
                timeout=10,
            )
        print(f"✅ Telegram: noma'lum shaxs - {action}", flush=True)
    except Exception as e:
        print(f"❌ Telegram xatosi (noma'lum): {e}", flush=True)


# ── Davomatni yozish + frontend va Telegram ga xabar ────────────────────────
def _save_and_notify(employee_id, name, position, confidence, camera_id, direction,
                     is_known, face_b64="", bbox=None, frame=None):
    try:
        from core.database import SessionLocal
        from models.employee import Employee
        from models.attendance import AttendanceLog, DirectionType, AttendanceStatus

        att_type = DirectionType.IN if direction == "entry" else DirectionType.OUT
        known = bool(is_known and employee_id)
        confidence = float(confidence or 0.0)
        db = SessionLocal()
        try:
            status = None
            if known:
                emp = db.query(Employee).filter(Employee.id == employee_id).first()
                if not emp:
                    return
                last = (db.query(AttendanceLog)
                        .filter(AttendanceLog.employee_id == employee_id, AttendanceLog.direction == att_type)
                        .order_by(AttendanceLog.timestamp.desc()).first())
                if last and last.timestamp and (datetime.now() - last.timestamp).total_seconds() < LOG_COOLDOWN_SEC:
                    return
                now_hm = datetime.now().strftime("%H:%M")
                if att_type == DirectionType.IN:
                    status = (AttendanceStatus.LATE if now_hm > (emp.expected_arrival_time or "09:00")
                              else AttendanceStatus.ON_TIME)
                else:
                    status = (AttendanceStatus.EARLY_LEAVE if now_hm < (emp.expected_departure_time or "18:00")
                              else AttendanceStatus.ON_TIME)
            else:
                name = "Noma'lum"

            # Rasmlar: yuz va qutisi chizilgan kadr
            snap_dir = Path(str(settings.static_dir)) / "snapshots"
            snap_dir.mkdir(parents=True, exist_ok=True)
            stamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
            tag = employee_id if known else "unknown"
            snapshot_path = frame_path = None
            if face_b64:
                fn = f"{stamp}_{tag}_face.jpg"
                (snap_dir / fn).write_bytes(base64.b64decode(face_b64))
                snapshot_path = f"/static/snapshots/{fn}"

            box = None
            if frame is not None and bbox:
                box = [int(v) for v in bbox]
                H, W = frame.shape[:2]
                bw, bh = box[2] - box[0], box[3] - box[1]
                px, py = int(bw * 0.6), int(bh * 0.6)
                cx1, cy1 = max(0, box[0] - px), max(0, box[1] - py)
                cx2, cy2 = min(W, box[2] + px), min(H, box[3] + py)
                img = frame[cy1:cy2, cx1:cx2].copy()
                rx1, ry1, rx2, ry2 = box[0] - cx1, box[1] - cy1, box[2] - cx1, box[3] - cy1
                ih, iw = img.shape[:2]
                sc = 700 / max(ih, iw) if max(ih, iw) > 700 else 1.0
                if sc != 1.0:
                    img = cv2.resize(img, (int(iw * sc), int(ih * sc)))
                    rx1, ry1, rx2, ry2 = [int(v * sc) for v in (rx1, ry1, rx2, ry2)]
                lines = ([name, f"ID:{employee_id}  {int(confidence * 100)}%"] if known
                         else [tr("unknown", bot_lang())])
                _draw_face_box(img, rx1, ry1, rx2, ry2, known, lines)
                fn = f"{stamp}_{tag}_frame.jpg"
                cv2.imwrite(str(snap_dir / fn), img, [cv2.IMWRITE_JPEG_QUALITY, 90])
                frame_path = f"/static/snapshots/{fn}"

            log = AttendanceLog(
                employee_id=employee_id if known else None,
                is_known=known,
                camera_id=camera_id,
                direction=att_type,
                status=status,
                confidence=confidence,
                snapshot_path=snapshot_path,
                frame_path=frame_path,
                bbox=json.dumps(box) if box else None,
                timestamp=datetime.now(),
            )
            db.add(log)
            db.commit()
            db.refresh(log)
            print(f"✅ Yozildi: {name} | {att_type.value} | "
                  f"{status.value if status else 'unknown'} | {confidence * 100:.1f}%", flush=True)

            if known:
                emoji = "✅" if direction == "entry" else "🏠"
                action = "KELDI" if direction == "entry" else "KETDI"
                if status == AttendanceStatus.LATE:
                    action += " (kechikdi)"
                message = f"{emoji} {name} {action}"
            else:
                message = "🚫 Noma'lum shaxs " + ("KELDI" if direction == "entry" else "KETDI")

            _notify_frontend({
                "type": "attendance",
                "log_id": log.id,
                "employee_id": employee_id if known else None,
                "is_known": known,
                "name": name,
                "position": position,
                "direction": direction,
                "status": status.value if status else None,
                "confidence": confidence,
                "camera_id": camera_id,
                "bbox": box,
                "frame_url": frame_path,
                "snapshot_url": snapshot_path,
                "message": message,
                "timestamp": datetime.now().isoformat(),
            })
            if known:
                threading.Thread(
                    target=_send_telegram_known,
                    args=(employee_id, name, position, direction, face_b64, confidence),
                    daemon=True,
                ).start()
            else:
                threading.Thread(
                    target=_send_telegram_unknown,
                    args=(direction, face_b64, confidence, camera_id),
                    daemon=True,
                ).start()
        finally:
            db.close()
    except Exception as e:
        logger.error(f"Davomat yozish xatosi: {e}")


# ── Yuzni tekislash (ArcFace standarti, 112x112) ─────────────────────────────
_ARCFACE_DST = np.array([
    [38.2946, 51.6963],
    [73.5318, 51.5014],
    [56.0252, 71.7366],
    [41.5493, 92.3655],
    [70.7299, 92.2041],
], dtype=np.float32)


def _align_face(img, landmarks, image_size=112):
    src = np.asarray(landmarks, dtype=np.float32).reshape(5, 2)
    M, _ = cv2.estimateAffinePartial2D(src, _ARCFACE_DST)
    if M is None:
        return cv2.resize(img, (image_size, image_size))
    return cv2.warpAffine(img, M, (image_size, image_size))


def _crop_face_b64(frame, x1, y1, x2, y2):
    h, w = frame.shape[:2]
    try:
        pad_x, pad_y = int((x2 - x1) * 0.4), int((y2 - y1) * 0.5)
        crop = frame[max(0, y1 - pad_y):min(h, y2 + pad_y), max(0, x1 - pad_x):min(w, x2 + pad_x)]
        if crop.size > 0:
            crop = cv2.resize(crop, (400, 400))
            _, buf = cv2.imencode(".jpg", crop, [cv2.IMWRITE_JPEG_QUALITY, 95])
            return base64.b64encode(buf).decode()
    except Exception:
        pass
    return ""


# ── Yuz sifati: noma'lum shaxs faqat yetarlicha aniq yuz bilan yoziladi ─────
MIN_FACE_PX = 60
MIN_FACE_SCORE = 0.70
EDGE_MARGIN = 4                 # yuz nuqtalari (ko'z, burun, og'iz) kadr ichida bo'lsin
YAW_MIN, YAW_MAX = 0.45, 2.2    # burun ko'zlar orasida (1.0 = to'g'ri qaragan)


def _face_ok(f, w, h):
    try:
        x, y, bw, bh = [float(v) for v in f[:4]]
        if len(f) > 14 and float(f[14]) < MIN_FACE_SCORE:
            return False
        if bw < MIN_FACE_PX or bh < MIN_FACE_PX:
            return False
        lm = np.array(f[4:14], dtype=np.float32).reshape(5, 2)
        for px, py in lm:
            if px < EDGE_MARGIN or py < EDGE_MARGIN or px > w - EDGE_MARGIN or py > h - EDGE_MARGIN:
                return False
            if px < x or px > x + bw or py < y or py > y + bh:
                return False
        re_, le, nose, rm, lmth = lm
        dl, dr = nose[0] - re_[0], le[0] - nose[0]
        if dl <= 0 or dr <= 0 or not (YAW_MIN <= dl / dr <= YAW_MAX):
            return False
        eyes_y, mouth_y = (re_[1] + le[1]) / 2, (rm[1] + lmth[1]) / 2
        return eyes_y < nose[1] < mouth_y
    except Exception:
        return False


# ── Rasmga matn va quti chizish ──────────────────────────────────────────────
_FONT_CANDIDATES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
]
_font_cache = {}


def _get_font(size):
    from PIL import ImageFont
    if size not in _font_cache:
        font = None
        for path in _FONT_CANDIDATES:
            try:
                font = ImageFont.truetype(path, size)
                break
            except Exception:
                continue
        _font_cache[size] = font or ImageFont.load_default()
    return _font_cache[size]


def _put_text(img, text, pos, fs, color, tk):
    """ASCII bo'lsa cv2, kirill va boshqa harflar bo'lsa PIL bilan chizadi."""
    if str(text).isascii():
        cv2.putText(img, text, pos, cv2.FONT_HERSHEY_SIMPLEX, fs, color, tk, cv2.LINE_AA)
        return
    try:
        from PIL import Image, ImageDraw
        pil = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
        rgb = (color[2], color[1], color[0])
        ImageDraw.Draw(pil).text(
            (int(pos[0]), int(pos[1])), text, font=_get_font(max(12, int(fs * 32))),
            fill=rgb, anchor="ls", stroke_width=max(0, (tk - 1) // 2), stroke_fill=rgb,
        )
        img[:] = cv2.cvtColor(np.array(pil), cv2.COLOR_RGB2BGR)
    except Exception:
        cv2.putText(img, "?", pos, cv2.FONT_HERSHEY_SIMPLEX, fs, color, tk, cv2.LINE_AA)


_FONT_REGULAR = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
    "/usr/share/fonts/truetype/ubuntu/Ubuntu-R.ttf",
]
_font_regular_cache = {}


def _get_font_regular(size):
    from PIL import ImageFont
    if size not in _font_regular_cache:
        font = None
        for path in _FONT_REGULAR:
            try:
                font = ImageFont.truetype(path, size)
                break
            except Exception:
                continue
        if font is None:
            try:
                font = ImageFont.load_default(size=size)
            except TypeError:
                font = ImageFont.load_default()
        _font_regular_cache[size] = font
    return _font_regular_cache[size]


def _draw_label(img, x1, y1, y2, lines, color):
    """Quti tepasida ingichka shriftli, yarim shaffof label (ism + ID/aniqlik)."""
    try:
        from PIL import Image, ImageDraw
        H, W = img.shape[:2]
        size = max(12, int(W / 44))
        fonts = [_get_font_regular(size)] + [_get_font_regular(max(10, int(size * 0.8)))] * (len(lines) - 1)
        pad_x, pad_y, gap = int(size * 0.55), int(size * 0.35), int(size * 0.25)

        pil = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB)).convert("RGBA")
        layer = Image.new("RGBA", pil.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        boxes = [d.textbbox((0, 0), t, font=f) for t, f in zip(lines, fonts)]
        tw = max(b[2] - b[0] for b in boxes)
        th = sum(b[3] - b[1] for b in boxes) + gap * (len(lines) - 1)
        bw, bh = tw + 2 * pad_x, th + 2 * pad_y

        bx = max(0, min(x1, W - bw))
        by = y1 - bh - 6
        if by < 0:
            by = min(H - bh, y2 + 6)

        accent = (color[2], color[1], color[0])           # BGR -> RGB
        ty = by + pad_y
        for i, (t, f, b) in enumerate(zip(lines, fonts, boxes)):
            fill = (255, 255, 255, 255) if i == 0 else accent + (255,)
            tx, tyy = bx + pad_x - b[0], ty - b[1]
            d.text((tx + 1, tyy + 1), t, font=f, fill=(0, 0, 0, 170))   # yengil soya (o'qilishi uchun)
            d.text((tx, tyy), t, font=f, fill=fill)
            ty += (b[3] - b[1]) + gap

        out = Image.alpha_composite(pil, layer).convert("RGB")
        img[:] = cv2.cvtColor(np.array(out), cv2.COLOR_RGB2BGR)
    except Exception as e:
        logger.debug(f"Label chizish xatosi: {e}")


def _draw_face_box(img, x1, y1, x2, y2, known, lines):
    H, W = img.shape[:2]
    color = (80, 220, 70) if known else (70, 70, 235)   # BGR: yashil / qizil
    bw, bh = x2 - x1, y2 - y1
    ct = max(2, int(W / 900))

    ov = img.copy()
    cv2.rectangle(ov, (x1, y1), (x2, y2), color, -1)
    cv2.addWeighted(ov, 0.18, img, 0.82, 0, img)
    cv2.rectangle(img, (x1, y1), (x2, y2), color, 1, cv2.LINE_AA)

    L = max(10, int(min(bw, bh) * 0.22))
    for (cx, cy, dx, dy) in ((x1, y1, 1, 1), (x2, y1, -1, 1), (x1, y2, 1, -1), (x2, y2, -1, -1)):
        cv2.line(img, (cx, cy), (cx + dx * L, cy), color, ct, cv2.LINE_AA)
        cv2.line(img, (cx, cy), (cx, cy + dy * L), color, ct, cv2.LINE_AA)

    c = max(2, int(min(bw, bh) * 0.025))
    for i in range(3):
        for j in range(3):
            px, py = x1 + int(bw * (j + 1) / 4), y1 + int(bh * (i + 1) / 4)
            cv2.line(img, (px - c, py), (px + c, py), color, 1, cv2.LINE_AA)
            cv2.line(img, (px, py - c), (px, py + c), color, 1, cv2.LINE_AA)

    _draw_label(img, x1, y1, y2, lines, color)


# ── ArcFace modeli (ikkala kamera uchun bitta, RAM tejaladi) ─────────────────
_rec_model = None
_rec_lock = threading.Lock()


def _get_rec_model():
    global _rec_model
    with _rec_lock:
        if _rec_model is None:
            from insightface.app import FaceAnalysis
            app = FaceAnalysis(name="buffalo_l", allowed_modules=["detection", "recognition"],
                               providers=onnx_providers())
            app.prepare(ctx_id=0, det_size=(320, 320))
            _rec_model = app.models["recognition"]
    return _rec_model


# ── Double logging oldini olish ─────────────────────────────────────────────
UNKNOWN_FAST_SEC = 0.8      # aniq begona yuz (o'xshashlik past) shuncha vaqtda yoziladi
UNKNOWN_SLOW_SEC = 2.5      # xodimga o'xshab turgan yuz (chegaraga yaqin) shuncha kutiladi
UNKNOWN_MIN_FRAMES = 3      # kamida shuncha kadrda noma'lum bo'lishi kerak
NEAR_MATCH_MARGIN = 0.08    # MATCH_THRESHOLD dan shuncha past bo'lsa ham "o'xshash" hisoblanadi
UNKNOWN_GONE_SEC = 1.0      # yuz shuncha vaqt ko'rinmasa, kuzatuv yakunlanadi
KNOWN_MEMORY_SEC = 3.0      # shu oraliqda AYNAN shu joyda tanilgan yuz bo'lsa, noma'lum yozilmaydi
SAME_FACE_IOU = 0.3         # ikki quti bitta yuz deb hisoblanishi uchun minimal IoU


def _iou(a, b):
    """Ikki qutining kesishish/birlashish nisbati (0..1)."""
    ix1, iy1 = max(a[0], b[0]), max(a[1], b[1])
    ix2, iy2 = min(a[2], b[2]), min(a[3], b[3])
    inter = max(0, ix2 - ix1) * max(0, iy2 - iy1)
    if inter == 0:
        return 0.0
    area = lambda r: (r[2] - r[0]) * (r[3] - r[1])
    return inter / float(area(a) + area(b) - inter)


def _spawn_save(*args):
    threading.Thread(target=_save_and_notify, args=args, daemon=True).start()


# ── Yuz tanish worker (har kamera uchun bittadan) ────────────────────────────
def _worker(cam: _Camera):
    detector = cv2.FaceDetectorYN_create(str(settings.yunet_path), "", (320, 320),
                                         score_threshold=0.55, nms_threshold=0.3, top_k=5000)
    rec_model = _get_rec_model()
    print(f"✅ {cam.label}: YuNet + ArcFace tayyor", flush=True)

    while _is_running:
        with cam.lock:
            frame = cam.frame.copy() if cam.frame is not None else None
        if frame is None:
            time.sleep(0.05)
            continue

        h, w = frame.shape[:2]
        detector.setInputSize((w, h))
        try:
            _, detected = detector.detect(frame)
        except Exception:
            time.sleep(0.05)
            continue

        now = time.time()
        results = []
        for f in (detected if detected is not None else []):
            x, y, bw, bh = map(int, f[:4])
            if bw < 40 or bh < 40:
                continue
            x1, y1 = max(0, x), max(0, y)
            x2, y2 = min(w, x + bw), min(h, y + bh)
            try:
                aligned = _align_face(frame, f[4:14])
                # get_feat BGR rasm kutadi (ichida o'zi RGB ga o'giradi)
                emb = rec_model.get_feat(aligned).flatten().astype(np.float32)
            except Exception as e:
                logger.debug(f"Embedding xatosi: {e}")
                continue

            ok, emp_id, name, position, sim = _match(emb)
            face_b64 = _crop_face_b64(frame, x1, y1, x2, y2)
            box = (x1, y1, x2, y2)
            results.append({
                "x1": x1, "y1": y1, "x2": x2, "y2": y2,
                "is_known": ok,
                "employee_id": emp_id,
                "name": name,
                "position": position,
                "confidence": round(sim, 3),
                "label": f"{name} ({position})" if ok else "Unknown",
                "face_img": face_b64,
            })

            if ok:
                cam.recent_known.append((now, box))
                # Shu joydagi kutilayotgan noma'lum yuz aslida shu xodim edi: bekor qilinadi
                cam.pending = [p for p in cam.pending if _iou(box, p["box"]) < SAME_FACE_IOU]
                if _should_log(f"{cam.id}_{emp_id}"):
                    _spawn_save(emp_id, name, position, sim, cam.id, cam.direction,
                                True, face_b64, box, frame)
            elif _face_ok(f, w, h):
                q = bw * bh                              # katta yuz = sifatliroq kadr
                p = max(cam.pending, key=lambda c: _iou(box, c["box"]), default=None)
                if p is not None and _iou(box, p["box"]) >= SAME_FACE_IOU:
                    p["last"], p["box"] = now, box
                    p["frames"] += 1
                    p["best_sim"] = max(p["best_sim"], sim)
                    if q > p["q"]:
                        p.update(q=q, emb=emb, sim=sim, face=face_b64, bbox=box, frame=frame)
                else:
                    cam.pending.append({"first": now, "last": now, "box": box, "q": q,
                                        "frames": 1, "best_sim": sim,
                                        "emb": emb, "sim": sim, "face": face_b64,
                                        "bbox": box, "frame": frame})

        # Noma'lum yuzlarni yakunlash
        cam.recent_known = [(t, b) for t, b in cam.recent_known if now - t < KNOWN_MEMORY_SEC]
        still = []
        for p in cam.pending:
            near = p["best_sim"] >= MATCH_THRESHOLD - NEAR_MATCH_MARGIN     # xodimga o'xshaydi
            need = UNKNOWN_SLOW_SEC if near else UNKNOWN_FAST_SEC
            ready = now - p["first"] >= need and p["frames"] >= UNKNOWN_MIN_FRAMES
            gone = now - p["last"] >= UNKNOWN_GONE_SEC
            if not ready and not gone:
                still.append(p)
                continue
            # yuz tez o'tib ketgan bo'lsa: faqat aniq begona va yetarli kadr bo'lsa yoziladi
            if gone and not ready and (near or p["frames"] < UNKNOWN_MIN_FRAMES):
                continue
            seen_known = any(_iou(b, p["box"]) >= SAME_FACE_IOU for _, b in cam.recent_known)
            if not seen_known and _is_new_unknown(p["emb"], cam.id):
                _spawn_save(None, "Noma'lum", "", p["sim"], cam.id, cam.direction,
                            False, p["face"], p["bbox"], p["frame"])
        cam.pending = still

        with cam.faces_lock:
            cam.faces[:] = results
        time.sleep(0.03)


# ── Kameradan kadr olish (uzilsa qayta ulanadi) ──────────────────────────────
def _capture_loop(cam: _Camera):
    if cam.source == "" or cam.source is None:
        print(f"❌ {cam.label}: manba .env da yo'q", flush=True)
        return
    cap = None
    while _is_running:
        if cap is None or not cap.isOpened():
            if cap is not None:
                cap.release()
            cap = cv2.VideoCapture(cam.source)
            if not cap.isOpened():
                print(f"❌ {cam.label} ochilmadi, 5s da qayta uriniladi", flush=True)
                time.sleep(5)
                continue
            print(f"✅ {cam.label} ulandi", flush=True)
        ret, frame = cap.read()
        if not ret:
            print(f"⚠️ {cam.label} kadr yo'q, qayta ulanmoqda", flush=True)
            cap.release()
            cap = None
            time.sleep(3)
            continue
        with cam.lock:
            cam.frame = frame
        time.sleep(0.03)
    if cap is not None:
        cap.release()


# ── Start / Stop ─────────────────────────────────────────────────────────────
def start_cameras():
    global _is_running
    if _is_running:
        print("⚠️ Kameralar allaqachon ishlamoqda!", flush=True)
        return
    _is_running = True
    reload_embeddings()
    for cam in CAMS.values():
        threading.Thread(target=_capture_loop, args=(cam,), daemon=True).start()
    for cam in CAMS.values():
        threading.Thread(target=_worker, args=(cam,), daemon=True).start()
    print("🚀 Ikkala kamera ham ishga tushdi!", flush=True)


def stop_cameras():
    global _is_running
    _is_running = False
    for cam in CAMS.values():
        with cam.lock:
            cam.frame = None
        with cam.faces_lock:
            cam.faces.clear()
    print("🛑 Kameralar to'xtatildi!", flush=True)


# ── API endpointlar ──────────────────────────────────────────────────────────
@router.get("/list")
async def list_cameras():
    return {"cameras": [
        {"id": "cam_out", "name": "Chiqish kamera (.81)"},
        {"id": "cam_in", "name": "Kirish kamera (.83)"},
    ]}


@router.post("/start")
async def start_all():
    global _main_loop
    _main_loop = asyncio.get_running_loop()
    start_cameras()
    return {"status": "started", "message": "Ikkala kamera ishga tushdi"}


@router.post("/stop")
async def stop_all():
    stop_cameras()
    return {"status": "stopped"}


@router.get("/status")
async def camera_status():
    return {
        "is_running": _is_running,
        "webcam_frame": CAMS["cam_out"].frame is not None,
        "ezviz_frame": CAMS["cam_in"].frame is not None,
        "embeddings": len(_index[1]),
    }


async def _stream(websocket: WebSocket, cam: _Camera):
    await websocket.accept()
    try:
        while True:
            with cam.lock:
                frame = cam.frame.copy() if cam.frame is not None else None
            if frame is None:
                await websocket.send_json({"waiting": True})
                await asyncio.sleep(0.2)
                continue
            with cam.faces_lock:
                faces = list(cam.faces)
            fh, fw = frame.shape[:2]
            _, buf = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 75])
            await websocket.send_json({
                "frame": base64.b64encode(buf).decode(),
                "faces": faces,
                "fw": fw,
                "fh": fh,
                "timestamp": time.time(),
            })
            await asyncio.sleep(0.04)
    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.error(f"{cam.label} stream xatosi: {e}")


@router.websocket("/stream/cam_out")
async def cam_out_stream(websocket: WebSocket):
    await _stream(websocket, CAMS["cam_out"])


@router.websocket("/stream/cam_in")
async def cam_in_stream(websocket: WebSocket):
    await _stream(websocket, CAMS["cam_in"])


@router.websocket("/stream/ezviz_0")   # eski frontend manzili
async def cam_in_stream_legacy(websocket: WebSocket):
    await _stream(websocket, CAMS["cam_in"])


@router.get("/snapshot/{cam_id}")
def camera_snapshot(cam_id: str, user=Depends(get_current_user), lang: str = Depends(get_lang)):
    cam = CAMS.get(cam_id)
    if cam is None:
        raise HTTPException(404, "Kamera topilmadi")
    with cam.lock:
        img = cam.frame.copy() if cam.frame is not None else None
    if img is None:
        raise HTTPException(503, "Kamera signali yo'q")
    with cam.faces_lock:
        faces = list(cam.faces)

    h, w = img.shape[:2]
    scale = 800 / w
    img = cv2.resize(img, (800, int(h * scale)))
    for f in faces:
        x1, y1, x2, y2 = [int(v * scale) for v in (f["x1"], f["y1"], f["x2"], f["y2"])]
        if f["is_known"]:
            lines = [f["name"], f"ID:{f['employee_id']}  {int(f['confidence'] * 100)}%"]
        else:
            lines = [tr("unknown", lang)]
        _draw_face_box(img, x1, y1, x2, y2, f["is_known"], lines)
    _put_text(img, tr("ai_faces", lang).format(n=len(faces)), (10, 26), 0.7, (255, 255, 255), 2)
    _, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 72])
    return Response(content=buf.tobytes(), media_type="image/jpeg", headers={"Cache-Control": "no-store"})