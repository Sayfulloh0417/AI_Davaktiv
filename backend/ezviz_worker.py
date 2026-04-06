import cv2
import time
import json
import numpy as np
import sqlite3
import requests
import os
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv

load_dotenv('/home/uzb/schoolguard/backend/.env')

# ── Sozlamalar ─────────────────────────────────────────────────────────────
RTSP_URL = "rtsp://admin:MCJXVV@192.168.0.102:554/h264/ch1/main/av_stream"
RESULTS_DIR = Path("/home/uzb/Desktop/EZVIZ_camera_results")
DB_PATH = Path("/home/uzb/schoolguard/backend/schoolguard.db")
DB_PATH = Path("/home/uzb/schoolguard/AI_school/school.db")
MATCH_THRESHOLD = 0.35
COOLDOWN_SEC = 30
RESULTS_DIR.mkdir(exist_ok=True)

# ── Cooldown ───────────────────────────────────────────────────────────────
_last_logged = {}

def should_log(key):
    now = time.time()
    if now - _last_logged.get(key, 0) >= COOLDOWN_SEC:
        _last_logged[key] = now
        return True
    return False

# ── Embeddinglarni yuklash ─────────────────────────────────────────────────
def load_embeddings():
    try:
        conn = sqlite3.connect(DB_PATH)
        cur = conn.cursor()
        cur.execute("SELECT student_id, embedding_data FROM face_embeddings")
        rows = cur.fetchall()
        conn.close()
        protos, meta = [], []
        for student_id, emb_blob in rows:
            emb = np.frombuffer(emb_blob, dtype=np.float32)
            protos.append(emb)
            meta.append(student_id)
        print(f"✅ {len(protos)} ta embedding yuklandi")
        return np.array(protos), meta
    except Exception as e:
        print(f"❌ Embedding yuklash xatosi: {e}")
        return None, []

# ── Student ma'lumotlari ───────────────────────────────────────────────────
def get_student(student_id):
    try:
        conn = sqlite3.connect(DB_PATH)
        cur = conn.cursor()
        cur.execute("""
            SELECT s.id, s.full_name, s.class_name, s.telegram_chat_id, sc.name
            FROM students s
            LEFT JOIN schools sc ON s.school_id = sc.id
            WHERE s.id = ?
        """, (student_id,))
        row = cur.fetchone()
        conn.close()
        if row:
            return {"id": row[0], "full_name": row[1], "class_name": row[2], 
                    "telegram_chat_id": row[3], "school_name": row[4]}
    except Exception as e:
        print(f"❌ Student yuklash xatosi: {e}")
    return None

# ── Natijani saqlash ───────────────────────────────────────────────────────
def save_result(student, confidence, frame):
    now = datetime.now()
    date_str = now.strftime("%Y-%m-%d")
    time_str = now.strftime("%H:%M:%S")
    
    # Rasm saqlash
    img_filename = f"{now.strftime('%Y%m%d_%H%M%S')}_{student['full_name'].replace(' ', '_')}.jpg"
    img_path = RESULTS_DIR / img_filename
    cv2.imwrite(str(img_path), frame)
    
    # JSON ga yozish
    json_path = RESULTS_DIR / f"{date_str}_results.json"
    results = []
    if json_path.exists():
        with open(json_path, 'r') as f:
            results = json.load(f)
    
    results.append({
        "date": date_str,
        "time": time_str,
        "student_id": student['id'],
        "full_name": student['full_name'],
        "class_name": student['class_name'],
        "school_name": student['school_name'],
        "confidence": round(confidence * 100, 1),
        "image": img_filename
    })
    
    with open(json_path, 'w') as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    
    print(f"✅ Saqlandi: {student['full_name']} | {time_str} | {round(confidence*100,1)}%")

# ── Telegram xabar ────────────────────────────────────────────────────────
def send_telegram(student, confidence):
    token = os.getenv("TELEGRAM_BOT_TOKEN")
    chat_id = student.get("telegram_chat_id")
    if not token or not chat_id:
        return
    try:
        now = datetime.now().strftime("%H:%M")
        msg = (f"✅ <b>{student['full_name']}</b> maktabga KELDI\n"
               f"🕐 Vaqt: {now}\n"
               f"📚 Sinf: {student['class_name']}\n"
               f"🎯 Aniqlik: {round(confidence*100,1)}%")
        requests.post(
            f"https://api.telegram.org/bot{token}/sendMessage",
            json={"chat_id": chat_id, "text": msg, "parse_mode": "HTML"},
            timeout=10
        )
        print(f"📱 Telegram yuborildi: {student['full_name']}")
    except Exception as e:
        print(f"❌ Telegram xatosi: {e}")

# ── Asosiy loop ────────────────────────────────────────────────────────────
def main():
    from insightface.app import FaceAnalysis
    
    print("🚀 Ezviz worker ishga tushdi...")
    
    # InsightFace yuklash
    face_app = FaceAnalysis(name="buffalo_l", providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
    face_app.prepare(ctx_id=0, det_size=(640, 640))
    print("✅ InsightFace yuklandi")
    
    # Embeddinglar
    protos, meta = load_embeddings()
    if protos is None:
        print("❌ Embedding yo'q — to'xtatildi")
        return
    
    # Kamera
    cap = cv2.VideoCapture(RTSP_URL)
    if not cap.isOpened():
        print("❌ Kamera ochilmadi!")
        return
    print("✅ Ezviz kamera ulandi!")
    
    frame_count = 0
    while True:
        ret, frame = cap.read()
        if not ret:
            print("⚠️ Frame o'qilmadi, qayta ulanmoqda...")
            cap.release()
            time.sleep(3)
            cap = cv2.VideoCapture(RTSP_URL)
            continue
        
        frame_count += 1
        # Har 10 ta frameda bir recognition qilamiz (resurs tejash)
        if frame_count % 10 != 0:
            continue
        
        # Kichraytirish
        small = cv2.resize(frame, (1280, 720))
        
        # Yuz topish
        faces = face_app.get(small)
        
        for face in faces:
            emb = face.embedding
            emb = emb / np.linalg.norm(emb)
            
            # Moslikni hisoblash
            sims = np.dot(protos, emb)
            idx = np.argmax(sims)
            sim = sims[idx]
            
            if sim >= MATCH_THRESHOLD:
                student_id = meta[idx]
                if should_log(student_id):
                    student = get_student(student_id)
                    if student:
                        save_result(student, sim, small)
                        send_telegram(student, sim)
    
    cap.release()

if __name__ == "__main__":
    main()
