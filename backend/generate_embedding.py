#!/usr/bin/env python3
"""
O'quvchi fotosi yuklangandan keyin avtomatik embedding yaratadi.
Bu skript backend API dan chaqiriladi.

Ishlatish:
  python3 generate_embedding.py <student_id> <photo_path>
"""
import os
import sys
import sqlite3
import numpy as np
import cv2
from pathlib import Path

AI_DB = Path(os.environ.get("AI_SCHOOL_DB", Path(__file__).resolve().parent.parent / "AI_school" / "school.db"))


def l2(x):
    x = x.astype(np.float32)
    return x / (np.linalg.norm(x) + 1e-9)


def generate_embedding(student_id: int, photo_path: str, full_name: str, class_name: str):
    from insightface.app import FaceAnalysis

    if not Path(photo_path).exists():
        print(f"❌ Rasm topilmadi: {photo_path}")
        return False

    img = cv2.imread(photo_path)
    if img is None:
        print(f"❌ Rasm o'qilmadi: {photo_path}")
        return False

    print("🔽 InsightFace yuklanmoqda...")
    app = FaceAnalysis(name="buffalo_l", providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
    app.prepare(ctx_id=0, det_size=(640, 640))

    faces = app.get(img)
    if not faces:
        print(f"❌ Rasmda yuz topilmadi: {photo_path}")
        return False

    best = max(faces, key=lambda f: (f.bbox[2]-f.bbox[0]) * (f.bbox[3]-f.bbox[1]))
    emb  = l2(best.embedding.astype(np.float32))
    blob = emb.tobytes()
    dim  = int(emb.shape[0])

    # AI_school DB ga saqlash
    conn = sqlite3.connect(str(AI_DB))
    cur  = conn.cursor()

    # Embeddingni yangilaymiz
    cur.execute("DELETE FROM student_embeddings WHERE student_id=?", (student_id,))
    cur.execute("INSERT INTO student_embeddings(student_id, embedding, model_name) VALUES(?,?,?)",
                (student_id, blob, "buffalo_l"))
    conn.commit()
    conn.close()

    print(f"✅ Embedding yaratildi: student_id={student_id} | {full_name}")

    # Frontend ga notification yuborish
    try:
        import urllib.request, json as _json
        msg = _json.dumps({
            "type": "embedding_ready",
            "student_id": student_id,
            "full_name": full_name,
            "message": f"Yangi o'quvchi bazaga muvaffaqiyatli qo'shildi!"
        }).encode()
        req = urllib.request.Request(
            os.environ.get("API_BASE_URL", "http://localhost:8000") + "/api/notify",
            data=msg,
            headers={"Content-Type": "application/json"},
            method="POST"
        )
        urllib.request.urlopen(req, timeout=3)
    except Exception as e:
        print(f"Notification xatosi: {e}")

    return True


if __name__ == "__main__":
    if len(sys.argv) < 5:
        print("Ishlatish: python3 generate_embedding.py <student_id> <photo_path> <full_name> <class_name>")
        sys.exit(1)

    sid        = int(sys.argv[1])
    photo_path = sys.argv[2]
    full_name  = sys.argv[3]
    class_name = sys.argv[4]

    ok = generate_embedding(sid, photo_path, full_name, class_name)
    sys.exit(0 if ok else 1)
