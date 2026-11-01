import cv2
import asyncio
import base64
import logging
import time
import sqlite3
import threading
import numpy as np
import os

def create_album(face_image, db_image):
    import base64
    from datetime import datetime
    
    album = {
        "id": datetime.now().strftime("%Y%m%d%H%M%S"),
        "timestamp": datetime.now().isoformat(),
        "images": []
    }
    
    if face_image and os.path.exists(face_image):
        with open(face_image, "rb") as f:
            face_base64 = base64.b64encode(f.read()).decode()
        album["images"].append({
            "type": "face",
            "data": face_base64
        })
    
    if db_image and os.path.exists(db_image):
        with open(db_image, "rb") as f:
            db_base64 = base64.b64encode(f.read()).decode()
        album["images"].append({
            "type": "database",
            "data": db_base64
        })
    
    return album

import requests
from pathlib import Path
from datetime import datetime
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from dotenv import load_dotenv

from core.config import settings
load_dotenv(Path(__file__).resolve().parents[1] / ".env")

from core.i18n import tr, bot_lang, get_lang
from fastapi import Depends as _Depends
logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/camera", tags=["Kamera"])

# ── Sozlamalar ────────────────────────────────────────────────────────────────
EZVIZ_RTSP      = settings.camera_in_rtsp    # KELDI kamera
if os.getenv("CAMERA_IN_SOURCE", "").lower() == "webcam":
    EZVIZ_RTSP = int(os.getenv("WEBCAM_INDEX", "0"))   # test: kompyuter webcami
CAMERA_OUT_RTSP = settings.camera_out_rtsp   # KETDI kamera
DB_PATH         = settings.backend_db_path
MATCH_THRESHOLD = settings.match_threshold
COOLDOWN_SEC    = 180   # bir xodim logi 3 daqiqa takrorlanmaydi
LOG_COOLDOWN_SEC = 180

# ── Global o'zgaruvchilar ─────────────────────────────────────────────────────
_webcam_frame      = None
_webcam_lock       = threading.Lock()
_webcam_faces      = []
_webcam_faces_lock = threading.Lock()

_ezviz_frame       = None
_ezviz_lock        = threading.Lock()
_ezviz_faces       = []          # ← YANGI: ezviz recognition natijalari
_ezviz_faces_lock  = threading.Lock()

_is_running  = False
_protos      = None
_meta        = []
_last_logged = {}

# FastAPI main loop — /api/notify uchun
_main_loop: asyncio.AbstractEventLoop = None

# ── Unknown tracking (embedding cache) ───────────────────────────────────────
_unknown_cache      = {"cam_out": [], "cam_in": []}
_unknown_cache_lock = threading.Lock()
UNKNOWN_SIM_THRESH  = 0.25
UNKNOWN_CACHE_TTL   = 180

def _is_new_unknown(emb: np.ndarray, camera_id: str) -> bool:
    now = time.time()
    with _unknown_cache_lock:
        cache = _unknown_cache[camera_id]
        _unknown_cache[camera_id] = [
            c for c in cache if now - c["first_seen"] < UNKNOWN_CACHE_TTL
        ]
        cache = _unknown_cache[camera_id]
        for c in cache:
            sim = float(np.dot(c["emb"], emb))
            if sim >= UNKNOWN_SIM_THRESH:
                return False
        _unknown_cache[camera_id].append({"emb": emb, "first_seen": now})
        return True

# ── Embedding yuklash ─────────────────────────────────────────────────────────
def _l2(x):
    x = x.astype(np.float32)
    return x / (np.linalg.norm(x) + 1e-9)

def _load_embeddings():
    global _protos, _meta
    conn = sqlite3.connect(str(DB_PATH))
    cur  = conn.cursor()
    cur.execute("""
        SELECT s.id, s.full_name, s.position, e.embedding
        FROM face_embeddings e
        JOIN employees s ON s.id = e.employee_id
        WHERE s.is_active = 1
    """)
    rows = cur.fetchall()
    conn.close()
    if not rows:
        logger.warning("Embedding yo'q!")
        return False
    by_sid, info = {}, {}
    for sid, name, cls, blob in rows:
        vec = np.frombuffer(blob, dtype=np.float32)
        vec = _l2(vec)
        by_sid.setdefault(sid, []).append(vec)
        info[sid] = (name, cls)
    protos, meta = [], []
    for sid in sorted(by_sid.keys()):
        arr   = np.stack(by_sid[sid])
        proto = _l2(arr.mean(axis=0))
        protos.append(proto)
        meta.append((sid, info[sid][0], info[sid][1]))
    _protos = np.stack(protos).astype(np.float32)
    _meta   = meta
    logger.info(f"✅ {len(meta)} ta embedding yuklandi")
    return True

def _match(emb):
    if _protos is None or len(_meta) == 0:
        return False, None, "Unknown", "", 0.0
    emb  = _l2(emb)
    sims = _protos @ emb
    idx  = int(np.argmax(sims))
    sim  = float(sims[idx])
    sid, name, cls = _meta[idx]
    if sim >= MATCH_THRESHOLD:
        return True, sid, name, cls, sim
    return False, None, "Unknown", "", sim

def _should_log(key):
    now = time.time()
    if now - _last_logged.get(key, 0) >= COOLDOWN_SEC:
        _last_logged[key] = now
        return True
    return False

# ── Frontend ga tez xabar (WebSocket notify) ─────────────────────────────────
def _notify_frontend(payload: dict):
    global _main_loop
    if _main_loop is None:
        return
    try:
        asyncio.run_coroutine_threadsafe(
            _post_notify(payload),
            _main_loop
        )
    except Exception as e:
        logger.error(f"Notify xatosi: {e}")

async def _post_notify(payload: dict):
    try:
        import httpx
        async with httpx.AsyncClient() as client:
            await client.post(f"{settings.api_base_url}/api/notify", json=payload, timeout=2)
    except Exception as e:
        logger.error(f"POST notify xatosi: {e}")

# ── Telegram xabar ────────────────────────────────────────────────────────────
def _get_school_name(school_id=None) -> str:
    return "Ofis"


def _merge_photos(face_b64: str, db_b64: str) -> bytes:
    try:
        from PIL import Image
        import io
        TARGET_H = 400
        imgs = []
        for b64 in [face_b64, db_b64]:
            if b64:
                img = Image.open(io.BytesIO(base64.b64decode(b64))).convert("RGB")
                ratio = TARGET_H / img.height
                img = img.resize((int(img.width * ratio), TARGET_H), Image.LANCZOS)
                imgs.append(img)
        if len(imgs) == 2:
            total_w = imgs[0].width + imgs[1].width
            merged = Image.new("RGB", (total_w, TARGET_H), (30, 30, 30))
            merged.paste(imgs[0], (0, 0))
            merged.paste(imgs[1], (imgs[0].width, 0))
            buf = io.BytesIO()
            merged.save(buf, format="JPEG", quality=90)
            return buf.getvalue()
        elif len(imgs) == 1:
            buf = io.BytesIO()
            imgs[0].save(buf, format="JPEG", quality=90)
            return buf.getvalue()
    except Exception as e:
        print(f"⚠️ merge xatosi: {e}", flush=True)
    return b""

def _send_telegram_known(student_id, name, cls, direction, school_id=1, face_b64="", confidence=0.0):
    try:
        import json as _json
        conn = sqlite3.connect(str(DB_PATH))
        cur  = conn.cursor()
        cur.execute(
            "SELECT NULL, full_name, position, photo_path FROM employees WHERE id=?",
            (student_id,)
        )
        row = cur.fetchone()
        conn.close()
        token      = os.getenv("TELEGRAM_BOT_TOKEN")
        admin_chat = os.getenv("TELEGRAM_CHANNEL_ID")
        if not token:
            return
        school_name = _get_school_name(school_id)
        emoji       = "✅" if direction == "entry" else "🏠"
        L           = bot_lang()
        action      = tr("tg_arrived", L) if direction == "entry" else tr("tg_left", L)
        now         = datetime.now().strftime("%H:%M")
        full_name   = row[1] if row else name
        class_name  = row[2] if row else cls
        photo_path  = row[3] if row else None
        msg = (
            f"{emoji} <b>{full_name}</b> {action}\n"
            f"🏢 {tr('tg_org', L)}: {school_name}\n"
            f"💼 {tr('tg_position', L)}: {class_name}\n"
            f"🕐 {tr('tg_time', L)}: {now}\n"
            f"🎯 {tr('tg_accuracy', L)}: {confidence*100:.1f}%"
        )

        def send_album(chat_id):
            db_photo_b64 = ""
            if photo_path:
                clean = photo_path.lstrip("/")
                db_path = str(settings.ai_photos_dir / clean.split('/')[-1])
                if os.path.exists(db_path):
                    with open(db_path, "rb") as pf:
                        db_photo_b64 = base64.b64encode(pf.read()).decode()
            merged = _merge_photos(face_b64, db_photo_b64)
            if merged:
                requests.post(
                    f"https://api.telegram.org/bot{token}/sendPhoto",
                    data={"chat_id": chat_id, "caption": msg, "parse_mode": "HTML"},
                    files={"photo": ("merged.jpg", merged, "image/jpeg")},
                    timeout=15
                )
            elif face_b64:
                requests.post(
                    f"https://api.telegram.org/bot{token}/sendPhoto",
                    data={"chat_id": chat_id, "caption": msg, "parse_mode": "HTML"},
                    files={"photo": ("face.jpg", base64.b64decode(face_b64), "image/jpeg")},
                    timeout=10
                )
            else:
                requests.post(
                    f"https://api.telegram.org/bot{token}/sendMessage",
                    json={"chat_id": chat_id, "text": msg, "parse_mode": "HTML"},
                    timeout=10
                )
        if admin_chat:
            send_album(admin_chat)
        if row and row[0]:
            send_album(row[0])
        print(f"✅ Telegram (tanilgan): {full_name} - {action}", flush=True)
    except Exception as e:
        print(f"❌ Telegram xatosi: {e}", flush=True)


def _send_telegram_unknown(direction, school_id=1, face_b64=""):
    try:
        token       = os.getenv("TELEGRAM_BOT_TOKEN")
        admin_chat  = os.getenv("TELEGRAM_CHANNEL_ID")
        if not token or not admin_chat:
            return
        school_name = _get_school_name(school_id)
        L           = bot_lang()
        action      = tr("tg_short_arrived", L) if direction == "entry" else tr("tg_short_left", L)
        now         = datetime.now().strftime("%H:%M")
        msg = (
            f"🚫 {tr('unknown_person', L)} {action}\n"
            f"🏢 {tr('tg_org', L)}: {school_name}\n"
            f"🕐 {tr('tg_time', L)}: {now}"
        )
        if face_b64:
            img_bytes = base64.b64decode(face_b64)
            requests.post(
                f"https://api.telegram.org/bot{token}/sendPhoto",
                data={"chat_id": admin_chat, "caption": msg, "parse_mode": "HTML"},
                files={"photo": ("face.jpg", img_bytes, "image/jpeg")},
                timeout=10
            )
        else:
            requests.post(
                f"https://api.telegram.org/bot{token}/sendMessage",
                json={"chat_id": admin_chat, "text": msg, "parse_mode": "HTML"},
                timeout=10
            )
        print(f"✅ Telegram (noma'lum): {action} {now}", flush=True)
    except Exception as e:
        print(f"❌ Telegram (noma'lum) xatosi: {e}", flush=True)

# ── Attendance yozish + Notify ────────────────────────────────────────────────
def _save_and_notify(student_id, name, cls, confidence, camera_id, direction, is_known, face_b64="", bbox=None, frame=None):
    try:
        import json
        from core.database import SessionLocal
        from models.employee import Employee
        from models.attendance import AttendanceLog, DirectionType, AttendanceStatus

        att_type = DirectionType.IN if direction == "entry" else DirectionType.OUT
        known = bool(is_known and student_id)
        confidence = float(confidence or 0.0)
        db = SessionLocal()
        try:
            status = None
            if known:
                emp = db.query(Employee).filter(Employee.id == student_id).first()
                if not emp:
                    return
                # 3 daqiqa ichida shu xodim, shu yo'nalishda qayta yozilmaydi
                last = (db.query(AttendanceLog)
                        .filter(AttendanceLog.employee_id == student_id, AttendanceLog.direction == att_type)
                        .order_by(AttendanceLog.timestamp.desc()).first())
                if last and last.timestamp and (datetime.now() - last.timestamp).total_seconds() < LOG_COOLDOWN_SEC:
                    return
                now_hm = datetime.now().strftime("%H:%M")
                if att_type == DirectionType.IN:
                    status = AttendanceStatus.LATE if now_hm > (emp.expected_arrival_time or "09:00") else AttendanceStatus.ON_TIME
                else:
                    status = AttendanceStatus.EARLY_LEAVE if now_hm < (emp.expected_departure_time or "18:00") else AttendanceStatus.ON_TIME
            else:
                name = "Noma'lum"

            # rasmlar: yuz va qutisi chizilgan to'liq kadr
            snap_dir = Path(str(settings.static_dir)) / "snapshots"
            snap_dir.mkdir(parents=True, exist_ok=True)
            stamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
            tag = student_id if known else "unknown"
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
                lines = [name, f"ID:{student_id}  {int(confidence * 100)}%"] if known else [tr("unknown", bot_lang())]
                _draw_face_box(img, rx1, ry1, rx2, ry2, known, lines)
                fn = f"{stamp}_{tag}_frame.jpg"
                cv2.imwrite(str(snap_dir / fn), img, [cv2.IMWRITE_JPEG_QUALITY, 90])
                frame_path = f"/static/snapshots/{fn}"

            log = AttendanceLog(
                employee_id=student_id if known else None,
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
            logger.info(f"✅ Yozildi: {name} | {att_type.value} | {status.value if status else 'unknown'} | {confidence*100:.1f}%")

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
                "employee_id": student_id if known else None,
                "is_known": known,
                "name": name,
                "position": cls,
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
                    args=(student_id, name, cls, direction, 1, face_b64, confidence),
                    daemon=True
                ).start()
        finally:
            db.close()
    except Exception as e:
        logger.error(f"Attendance xatosi: {e}")

# ── Yuz alignment ─────────────────────────────────────────────────────────────
def _align_face(img, landmarks, image_size=112):
    dst = np.array([
        [38.2946, 51.6963],
        [73.5318, 51.5014],
        [56.0252, 71.7366],
        [41.5493, 92.3655],
        [70.7299, 92.2041],
    ], dtype=np.float32)
    src = landmarks.reshape(5, 2).astype(np.float32)
    M, _ = cv2.estimateAffinePartial2D(src, dst)
    if M is None:
        return cv2.resize(img, (image_size, image_size))
    aligned = cv2.warpAffine(img, M, (image_size, image_size))
    return aligned

# ── Yuz crop helper ───────────────────────────────────────────────────────────
def _crop_face_b64(frame, x1, y1, x2, y2):
    h, w = frame.shape[:2]
    try:
        pad_x = int((x2 - x1) * 0.4)
        pad_y = int((y2 - y1) * 0.5)
        x1p = max(0, x1 - pad_x)
        y1p = max(0, y1 - pad_y)
        x2p = min(w, x2 + pad_x)
        y2p = min(h, y2 + pad_y)
        crop = frame[y1p:y2p, x1p:x2p]
        if crop.size > 0:
            crop = cv2.resize(crop, (400, 400))
            _, buf = cv2.imencode('.jpg', crop, [cv2.IMWRITE_JPEG_QUALITY, 95])
            return base64.b64encode(buf).decode()
    except Exception:
        pass
    return ""

# ── Yuz sifati: noma'lum shaxs faqat to'liq, to'g'ri qaragan yuz bilan yoziladi ─
MIN_FACE_PX    = 70      # yuz kamida shuncha piksel
MIN_FACE_SCORE = 0.80    # YuNet ishonchi
EDGE_MARGIN    = 8       # kadr chetidan masofa
YAW_MIN, YAW_MAX = 0.6, 1.67   # burun ko'zlar orasida o'rtada bo'lishi (1.0 = to'g'ri)

def _face_ok(f, w, h):
    try:
        x, y, bw, bh = [float(v) for v in f[:4]]
        if len(f) > 14 and float(f[14]) < MIN_FACE_SCORE:
            return False
        if bw < MIN_FACE_PX or bh < MIN_FACE_PX:
            return False
        if x < EDGE_MARGIN or y < EDGE_MARGIN or x + bw > w - EDGE_MARGIN or y + bh > h - EDGE_MARGIN:
            return False
        lm = np.array(f[4:14], dtype=np.float32).reshape(5, 2)
        for px, py in lm:
            if px < x or px > x + bw or py < y or py > y + bh:
                return False
        re, le, nose, rm, lmth = lm
        dl, dr = nose[0] - re[0], le[0] - nose[0]
        if dl <= 0 or dr <= 0:
            return False
        if not (YAW_MIN <= dl / dr <= YAW_MAX):
            return False
        eyes_y = (re[1] + le[1]) / 2
        mouth_y = (rm[1] + lmth[1]) / 2
        if not (eyes_y < nose[1] < mouth_y):
            return False
        return True
    except Exception:
        return False


_FONT_CANDIDATES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
]
_font_cache = {}

def _get_font(size):
    from PIL import ImageFont
    if size in _font_cache:
        return _font_cache[size]
    f = None
    for path in _FONT_CANDIDATES:
        try:
            f = ImageFont.truetype(path, size)
            break
        except Exception:
            continue
    if f is None:
        f = ImageFont.load_default()
    _font_cache[size] = f
    return f

def _put_text(img, text, pos, fs, color, tk):
    """ASCII bo'lsa cv2, kirill/boshqa harf bo'lsa PIL bilan chizadi."""
    if str(text).isascii():
        cv2.putText(img, text, pos, cv2.FONT_HERSHEY_SIMPLEX, fs, color, tk, cv2.LINE_AA)
        return
    try:
        import numpy as _np
        from PIL import Image, ImageDraw
        pil = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
        d = ImageDraw.Draw(pil)
        rgb = (color[2], color[1], color[0])
        d.text((int(pos[0]), int(pos[1])), text, font=_get_font(max(12, int(fs * 32))),
               fill=rgb, anchor="ls", stroke_width=max(0, (tk - 1) // 2), stroke_fill=rgb)
        img[:] = cv2.cvtColor(_np.array(pil), cv2.COLOR_RGB2BGR)
    except Exception:
        cv2.putText(img, "?", pos, cv2.FONT_HERSHEY_SIMPLEX, fs, color, tk, cv2.LINE_AA)

# ── Chiroyli yuz qutisi: shaffof to'ldirilgan, yupqa chiziq, matn yon tomonda ──
def _draw_face_box(img, x1, y1, x2, y2, known, lines):
    H, W = img.shape[:2]
    color = (80, 220, 70) if known else (70, 70, 235)   # BGR: yashil / qizil
    bw, bh = x2 - x1, y2 - y1
    th = max(2, int(W / 700))
    ct = max(2, int(W / 900))   # burchak qalinligi (kichikroq = ingichkaroq)

    # yengil shaffof to'ldirish
    ov = img.copy()
    cv2.rectangle(ov, (x1, y1), (x2, y2), color, -1)
    cv2.addWeighted(ov, 0.18, img, 0.82, 0, img)

    # yupqa to'liq kontur
    cv2.rectangle(img, (x1, y1), (x2, y2), color, 1, cv2.LINE_AA)

    # burchak chiziqlari (qalin)
    L = max(10, int(min(bw, bh) * 0.22))
    for (cx, cy, dx, dy) in ((x1, y1, 1, 1), (x2, y1, -1, 1), (x1, y2, 1, -1), (x2, y2, -1, -1)):
        cv2.line(img, (cx, cy), (cx + dx * L, cy), color, ct, cv2.LINE_AA)
        cv2.line(img, (cx, cy), (cx, cy + dy * L), color, ct, cv2.LINE_AA)

    # 3x3 setka: 9 ta kichik + belgisi
    c = max(2, int(min(bw, bh) * 0.025))
    for i in range(3):
        for j in range(3):
            px = x1 + int(bw * (j + 1) / 4)
            py = y1 + int(bh * (i + 1) / 4)
            cv2.line(img, (px - c, py), (px + c, py), color, 1, cv2.LINE_AA)
            cv2.line(img, (px, py - c), (px, py + c), color, 1, cv2.LINE_AA)

    # matn: kattaroq, quti tepasida (joy bo'lmasa pastida)
    fs = max(0.6, W / 1300)
    tk = 2
    step = int(30 * fs) + 4
    block_h = step * len(lines)
    ty = y1 - block_h + step - 8
    if ty < step:
        ty = y2 + step
    tx = max(2, min(x1, W - 220))
    for i, t in enumerate(lines):
        pos = (tx, ty + i * step)
        _put_text(img, t, pos, fs, (0, 0, 0), tk + 3)
        _put_text(img, t, pos, fs, (255, 255, 255), tk)

# ── WEBCAM recognition worker ─────────────────────────────────────────────────
def _webcam_worker():
    YUNET_PATH = str(settings.yunet_path)
    detector = cv2.FaceDetectorYN_create(YUNET_PATH, "", (320, 320), score_threshold=0.55, nms_threshold=0.3, top_k=5000)
    from insightface.app import FaceAnalysis
    _app = FaceAnalysis(name="buffalo_l", providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
    _app.prepare(ctx_id=0, det_size=(320, 320))
    rec_model = _app.models["recognition"]
    logger.info("✅ Webcam worker: YuNet + Align + ArcFace tayyor")

    while _is_running:
        with _webcam_lock:
            frame = _webcam_frame.copy() if _webcam_frame is not None else None
        if frame is None:
            time.sleep(0.05)
            continue
        h, w = frame.shape[:2]
        detector.setInputSize((w, h))
        try:
            _, faces_yunet = detector.detect(frame)
        except Exception:
            time.sleep(0.05)
            continue

        results = []
        if faces_yunet is None:
            with _webcam_faces_lock:
                _webcam_faces.clear()
                _webcam_faces.extend(results)
            time.sleep(0.03)
            continue

        for f in faces_yunet:
            x, y, bw, bh = map(int, f[:4])
            if bw < 40 or bh < 40:
                continue
            x1, y1 = max(0, x), max(0, y)
            x2, y2 = min(w, x + bw), min(h, y + bh)
            landmarks = f[4:14]
            try:
                aligned = _align_face(frame, landmarks)
                aligned_rgb = cv2.cvtColor(aligned, cv2.COLOR_BGR2RGB)
                embedding = rec_model.get_feat(aligned_rgb).flatten()
            except Exception as e:
                logger.debug(f"Embedding xatosi: {e}")
                continue

            ok, sid, name, cls, sim = _match(embedding.astype(np.float32))
            face_b64 = _crop_face_b64(frame, x1, y1, x2, y2)

            results.append({
                "x1": x1, "y1": y1, "x2": x2, "y2": y2,
                "is_known":   ok,
                "student_id": sid,
                "name":       name,
                "cls":        cls,
                "confidence": round(float(sim), 3),
                "label":      f"{name} ({cls})" if ok else "Unknown",
                "face_img":   face_b64,
            })

            if ok:
                key = f"webcam_{sid}"
                if _should_log(key):
                    threading.Thread(target=_save_and_notify, args=(sid, name, cls, sim, "cam_out", "exit", True, face_b64, (x1, y1, x2, y2), frame), daemon=True).start()
            elif _face_ok(f, w, h):
                unknown_key = f"webcam_unknown_{hash(tuple(embedding.astype(np.float32).round(1).tolist())) % 10000}"
                if _is_new_unknown(embedding.astype(np.float32), "cam_out") and _should_log(unknown_key):
                    threading.Thread(target=_save_and_notify, args=(None, "Noma'lum", "", float(sim), "cam_out", "exit", False, face_b64, (x1, y1, x2, y2), frame), daemon=True).start()

        with _webcam_faces_lock:
            _webcam_faces.clear()
            _webcam_faces.extend(results)
        time.sleep(0.03)

# ── EZVIZ recognition worker (video yozishsiz) ────────────────────────────────
def _ezviz_worker():
    YUNET_PATH = str(settings.yunet_path)
    detector = cv2.FaceDetectorYN_create(YUNET_PATH, "", (320, 320), score_threshold=0.55, nms_threshold=0.3, top_k=5000)
    from insightface.app import FaceAnalysis
    _app = FaceAnalysis(name="buffalo_l", providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
    _app.prepare(ctx_id=0, det_size=(320, 320))
    rec_model = _app.models["recognition"]
    logger.info("✅ Ezviz worker: YuNet + Align + ArcFace tayyor (video yozishsiz)")

    while _is_running:
        with _ezviz_lock:
            frame = _ezviz_frame.copy() if _ezviz_frame is not None else None
        if frame is None:
            time.sleep(0.05)
            continue

        # ── Yuz detection ─────────────────────────────────────────────────
        h, w = frame.shape[:2]
        detector.setInputSize((w, h))
        try:
            _, faces_yunet = detector.detect(frame)
        except Exception:
            time.sleep(0.05)
            continue

        results = []
        if faces_yunet is None:
            with _ezviz_faces_lock:
                _ezviz_faces.clear()
                _ezviz_faces.extend(results)
            time.sleep(0.03)
            continue

        for f in faces_yunet:
            x, y, bw, bh = map(int, f[:4])
            if bw < 40 or bh < 40:
                continue
            x1, y1 = max(0, x), max(0, y)
            x2, y2 = min(w, x + bw), min(h, y + bh)
            landmarks = f[4:14]

            try:
                aligned     = _align_face(frame, landmarks)
                aligned_rgb = cv2.cvtColor(aligned, cv2.COLOR_BGR2RGB)
                embedding   = rec_model.get_feat(aligned_rgb).flatten()
            except Exception as e:
                logger.debug(f"Embedding xatosi: {e}")
                continue

            ok, sid, name, cls, sim = _match(embedding.astype(np.float32))
            face_b64 = _crop_face_b64(frame, x1, y1, x2, y2)

            results.append({
                "x1": x1, "y1": y1, "x2": x2, "y2": y2,
                "is_known":   ok,
                "student_id": sid,
                "name":       name,
                "cls":        cls,
                "confidence": round(float(sim), 3),
                "label":      f"{name} ({cls})" if ok else "Unknown",
                "face_img":   face_b64,
            })

            if ok:
                key = f"ezviz_{sid}"
                if _should_log(key):
                    threading.Thread(
                        target=_save_and_notify,
                        args=(sid, name, cls, sim, "cam_in", "entry", True, face_b64, (x1, y1, x2, y2), frame),
                        daemon=True
                    ).start()
            elif _face_ok(f, w, h):
                unknown_key = f"ezviz_unknown_{hash(tuple(embedding.astype(np.float32).round(1).tolist())) % 10000}"
                if _is_new_unknown(embedding.astype(np.float32), "cam_in") and _should_log(unknown_key):
                    threading.Thread(
                        target=_save_and_notify,
                        args=(None, "Noma'lum", "", float(sim), "cam_in", "entry", False, face_b64, (x1, y1, x2, y2), frame),
                        daemon=True
                    ).start()

        with _ezviz_faces_lock:
            _ezviz_faces.clear()
            _ezviz_faces.extend(results)
        time.sleep(0.03)

# ── Kamera capture threadlari (uzilsa qayta ulanadi) ──────────────────────────
def _ezviz_capture():
    global _ezviz_frame
    _capture_loop("cam_in (keldi)", EZVIZ_RTSP, _ezviz_lock, lambda f: globals().__setitem__("_ezviz_frame", f))

def _webcam_capture():
    global _webcam_frame
    _capture_loop("cam_out (ketdi)", CAMERA_OUT_RTSP, _webcam_lock, lambda f: globals().__setitem__("_webcam_frame", f))

def _capture_loop(label, url, lock, setter):
    if url == "" or url is None:
        print(f"❌ {label}: manba .env da yo'q", flush=True)
        return
    cap = None
    while _is_running:
        if cap is None or not cap.isOpened():
            if cap is not None:
                cap.release()
            cap = cv2.VideoCapture(url)
            if not cap.isOpened():
                print(f"❌ {label} ochilmadi, 5s da qayta uriniladi", flush=True)
                time.sleep(5)
                continue
            print(f"✅ {label} ulandi", flush=True)
        ret, frame = cap.read()
        if not ret:
            print(f"⚠️ {label} kadr yo'q, qayta ulanmoqda", flush=True)
            cap.release()
            cap = None
            time.sleep(3)
            continue
        with lock:
            setter(frame)
        time.sleep(0.03)
    if cap is not None:
        cap.release()

# ── Start / Stop ──────────────────────────────────────────────────────────────
def start_cameras():
    global _is_running
    if _is_running:
        print("⚠️ Kameralar allaqachon ishlamoqda!", flush=True)
        return
    _is_running = True
    _load_embeddings()

    threading.Thread(target=_ezviz_capture, daemon=True).start()
    threading.Thread(target=_webcam_capture, daemon=True).start()
    threading.Thread(target=_webcam_worker, daemon=True).start()
    time.sleep(2)
    threading.Thread(target=_ezviz_worker,  daemon=True).start()
    print("🚀 Ikkala kamera ham ishga tushdi!", flush=True)

def stop_cameras():
    global _is_running
    _is_running = False
    print("🛑 Kameralar to'xtatildi!", flush=True)

# ── API Endpointlar ───────────────────────────────────────────────────────────
@router.get("/list")
async def list_cameras():
    return {"cameras": [
        {"id": "cam_out", "name": "Chiqish kamera (.81)"},
        {"id": "cam_in",  "name": "Kirish kamera (.83)"},
    ]}

@router.post("/start")
async def start_all():
    global _main_loop
    _main_loop = asyncio.get_event_loop()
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
        "webcam_frame": _webcam_frame is not None,
        "ezviz_frame":  _ezviz_frame  is not None,
        "embeddings":   len(_meta),
    }

# ── WEBCAM stream ─────────────────────────────────────────────────────────────
@router.websocket("/stream/cam_out")
async def webcam_stream(websocket: WebSocket):
    global _webcam_frame
    await websocket.accept()

    cap = cv2.VideoCapture(CAMERA_OUT_RTSP)
    if not cap.isOpened():
        await websocket.send_json({"error": "Hikvision kamera ochilmadi"})
        await websocket.close()
        return

    logger.info("✅ Webcam stream ochildi")

    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                await asyncio.sleep(0.1)
                continue

            with _webcam_lock:
                _webcam_frame = frame.copy()

            with _webcam_faces_lock:
                faces = list(_webcam_faces)

            fh, fw = frame.shape[:2]
            _, buf = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 75])
            frame_b64 = base64.b64encode(buf).decode()

            await websocket.send_json({
                "frame":     frame_b64,
                "faces":     faces,
                "fw":        fw,
                "fh":        fh,
                "timestamp": time.time(),
            })
            await asyncio.sleep(0.04)

    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.error(f"Webcam stream xatosi: {e}")
    finally:
        cap.release()
        with _webcam_lock:
            _webcam_frame = None
        logger.info("Webcam stream yopildi")

# ── EZVIZ stream ──────────────────────────────────────────────────────────────
@router.websocket("/stream/ezviz_0")
async def ezviz_stream(websocket: WebSocket):
    await websocket.accept()
    logger.info("✅ Ezviz stream ochildi")

    try:
        while True:
            with _ezviz_lock:
                frame = _ezviz_frame.copy() if _ezviz_frame is not None else None

            if frame is None:
                # Kamera hali tayyor emas — kutamiz
                await websocket.send_json({"waiting": True})
                await asyncio.sleep(0.2)
                continue

            with _ezviz_faces_lock:
                faces = list(_ezviz_faces)

            fh, fw = frame.shape[:2]
            _, buf = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, 75])
            frame_b64 = base64.b64encode(buf).decode()

            await websocket.send_json({
                "frame":     frame_b64,
                "faces":     faces,
                "fw":        fw,
                "fh":        fh,
                "timestamp": time.time(),
            })
            await asyncio.sleep(0.04)

    except WebSocketDisconnect:
        pass
    except Exception as e:
        logger.error(f"Ezviz stream xatosi: {e}")
    finally:
        logger.info("Ezviz stream yopildi")


# ── Jonli ko'rinish: AI qutilari chizilgan kadr (frontend uchun) ──────────────
from fastapi import Depends, Response, HTTPException
from core.dependencies import get_current_user

@router.get("/snapshot/{cam}")
def camera_snapshot(cam: str, user=Depends(get_current_user), lang: str = _Depends(get_lang)):
    if cam == "cam_in":
        lock, faces_lock, faces_ref = _ezviz_lock, _ezviz_faces_lock, _ezviz_faces
        frame = _ezviz_frame
    elif cam == "cam_out":
        lock, faces_lock, faces_ref = _webcam_lock, _webcam_faces_lock, _webcam_faces
        frame = _webcam_frame
    else:
        raise HTTPException(404, "Kamera topilmadi")
    if frame is None:
        raise HTTPException(503, "Kamera signali yo'q")
    with lock:
        img = frame.copy()
    with faces_lock:
        faces = list(faces_ref)

    h, w = img.shape[:2]
    scale = 800 / w
    img = cv2.resize(img, (800, int(h * scale)))
    for f in faces:
        x1, y1, x2, y2 = [int(v * scale) for v in (f["x1"], f["y1"], f["x2"], f["y2"])]
        if f["is_known"]:
            lines = [f["name"], f"ID:{f['student_id']}  {int(f['confidence'] * 100)}%"]
        else:
            lines = [tr("unknown", lang)]
        _draw_face_box(img, x1, y1, x2, y2, f["is_known"], lines)
    _put_text(img, tr("ai_faces", lang).format(n=len(faces)), (10, 26), 0.7, (255, 255, 255), 2)
    ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 72])
    return Response(content=buf.tobytes(), media_type="image/jpeg", headers={"Cache-Control": "no-store"})
