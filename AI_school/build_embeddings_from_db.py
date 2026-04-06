import sqlite3
from pathlib import Path
import cv2
import numpy as np
from insightface.app import FaceAnalysis

DB_PATH = "school.db"

def l2_normalize(vec: np.ndarray) -> np.ndarray:
    vec = vec.astype(np.float32)
    return vec / (np.linalg.norm(vec) + 1e-9)

def main():
    if not Path(DB_PATH).exists():
        print("❌ school.db topilmadi.")
        return

    # ArcFace/InsightFace: o‘zi detect + embedding qiladi
    print("🔽 ArcFace (InsightFace) yuklanyapti...")
    app = FaceAnalysis(name="buffalo_l", providers=["CPUExecutionProvider"])
    app.prepare(ctx_id=-1, det_size=(640, 640))

    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON;")
    cur = conn.cursor()

    cur.execute("SELECT student_id, full_name, photo_path FROM students")
    students = cur.fetchall()

    if not students:
        print("⚠️ students jadvali bo‘sh.")
        conn.close()
        return

    ok_count = 0
    fail_count = 0

    for student_id, full_name, photo_path in students:
        if not photo_path:
            print(f"⚠️ student_id={student_id} | {full_name}: photo_path yo‘q")
            fail_count += 1
            continue

        if not Path(photo_path).exists():
            print(f"❌ student_id={student_id} | {full_name}: rasm topilmadi -> {photo_path}")
            fail_count += 1
            continue

        img = cv2.imread(photo_path)
        if img is None:
            print(f"❌ student_id={student_id} | {full_name}: rasm o‘qilmadi -> {photo_path}")
            fail_count += 1
            continue

        faces = app.get(img)  # <-- MUHIM: rasmni to‘liq beramiz
        if not faces:
            print(f"❌ student_id={student_id} | {full_name}: InsightFace yuz topolmadi -> {photo_path}")
            fail_count += 1
            continue

        # rasmda bir nechta yuz bo‘lsa, eng kattasini tanlaymiz
        best = max(faces, key=lambda f: (f.bbox[2]-f.bbox[0]) * (f.bbox[3]-f.bbox[1]))
        emb = best.embedding.astype(np.float32)
        emb = l2_normalize(emb)

        blob = emb.tobytes()
        dim = int(emb.shape[0])

        # avvalgisini o‘chirib, bittasini saqlaymiz (xohlasangiz o‘chirmaymiz)
        cur.execute("DELETE FROM student_embeddings WHERE student_id = ?", (student_id,))
        cur.execute(
            "INSERT INTO student_embeddings(student_id, embedding, model_name, dim) VALUES (?, ?, ?, ?)",
            (student_id, blob, "ArcFace", dim)
        )
        conn.commit()

        print(f"✅ OK: student_id={student_id} | {full_name} | embedding saved")
        ok_count += 1

    conn.close()
    print("\n====== DONE ======")
    print(f"✅ Success: {ok_count}")
    print(f"❌ Failed : {fail_count}")
    print("Tekshiruv: SELECT COUNT(*) FROM student_embeddings")

if __name__ == "__main__":
    main()