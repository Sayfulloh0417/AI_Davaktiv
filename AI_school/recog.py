import cv2
import sqlite3
import time
import numpy as np
from pathlib import Path
from insightface.app import FaceAnalysis

DB_PATH = Path("school.db")

# Match threshold (cosine similarity). 0.40~0.55 oralig'ida sozlanadi.
MATCH_THRESHOLD = 0.45

# Tezlik uchun: har nechanchi frame'da inference qilinsin
PROCESS_EVERY = 3

# Model ichida ishlaydigan kichik frame (ekranda katta qoladi!)
SMALL_W, SMALL_H = 640, 360

# Natijani ushlab turish (sekund) - flicker/qotish kamayadi
HOLD_SEC = 0.6

# Kamera o'lchami (ekranda ko'rinadigan)
CAM_W, CAM_H = 1280, 720


def l2_normalize(x: np.ndarray) -> np.ndarray:
    x = x.astype(np.float32)
    return x / (np.linalg.norm(x) + 1e-9)


def load_student_prototypes():
    """
    student_embeddings dagi embeddinglardan har student uchun bitta prototype (mean) yasaydi.
    Return:
      protos: (N, D) float32 (normalized)
      meta:   list of (student_id, full_name, class_name)
    """
    if not DB_PATH.exists():
        print(f"❌ DB topilmadi: {DB_PATH}")
        return None, []

    conn = sqlite3.connect(str(DB_PATH))
    cur = conn.cursor()
    cur.execute("""
        SELECT s.student_id, s.full_name, s.class_name, e.embedding, e.dim
        FROM student_embeddings e
        JOIN students s ON s.student_id = e.student_id
        ORDER BY s.student_id
    """)
    rows = cur.fetchall()
    conn.close()

    if not rows:
        return None, []

    by_sid = {}
    info = {}

    for sid, name, cls, blob, dim in rows:
        vec = np.frombuffer(blob, dtype=np.float32)
        if dim and vec.shape[0] != dim:
            vec = vec[:dim]
        vec = l2_normalize(vec)

        by_sid.setdefault(sid, []).append(vec)
        info[sid] = (name, cls)

    protos = []
    meta = []
    for sid in sorted(by_sid.keys()):
        arr = np.stack(by_sid[sid], axis=0)  # (k, d)
        proto = l2_normalize(arr.mean(axis=0))
        protos.append(proto)

        name, cls = info[sid]
        meta.append((sid, name, cls))

    return np.stack(protos).astype(np.float32), meta


def match_embedding(emb: np.ndarray, protos: np.ndarray, meta):
    """
    emb: (D,)
    protos: (N, D) normalized
    """
    emb = l2_normalize(emb)
    sims = protos @ emb  # cosine similarity
    idx = int(np.argmax(sims))
    best_sim = float(sims[idx])

    sid, name, cls = meta[idx]
    if best_sim >= MATCH_THRESHOLD:
        return True, name, cls, best_sim
    return False, "Unknown", "", best_sim


def main():
    protos, meta = load_student_prototypes()
    if protos is None or not meta:
        print("❌ DB da embedding yo‘q. Avval build_embeddings_from_db.py ni ishlating.")
        return

    print(f"✅ DB protos loaded: {len(meta)} students")

    print("🔽 ArcFace (InsightFace) yuklanyapti...")
    app = FaceAnalysis(name="buffalo_l", providers=["CPUExecutionProvider"])
    # det_size kichikroq = tezroq (camera uchun yetarli)
    app.prepare(ctx_id=-1, det_size=(320, 320))

    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("❌ Kamera ochilmadi.")
        return

    cap.set(cv2.CAP_PROP_FRAME_WIDTH, CAM_W)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, CAM_H)

    frame_id = 0
    last_faces = []   # [(x1,y1,x2,y2,label,sim), ...] katta frame koordinatasida
    last_update = 0.0

    prev = time.time()
    print("✅ Face Recognition boshlandi. (q bosib chiqish)")

    while True:
        ok, frame = cap.read()
        if not ok:
            break

        frame_id += 1
        H, W = frame.shape[:2]

        now = time.time()
        fps = 1.0 / (now - prev) if now != prev else 0.0
        prev = now

        do_infer = (frame_id % PROCESS_EVERY == 0)

        if do_infer:
            frame_small = cv2.resize(frame, (SMALL_W, SMALL_H))
            sx = W / SMALL_W
            sy = H / SMALL_H

            faces = app.get(frame_small)  # detect+align+embedding

            results = []
            for f in faces:
                x1, y1, x2, y2 = f.bbox.astype(int)

                # small -> big
                x1 = int(x1 * sx); x2 = int(x2 * sx)
                y1 = int(y1 * sy); y2 = int(y2 * sy)

                emb = f.embedding.astype(np.float32)
                ok_m, name, cls, sim = match_embedding(emb, protos, meta)
                label = f"{name} ({cls})" if ok_m else "Unknown"

                results.append((x1, y1, x2, y2, label, sim))

            last_faces = results
            last_update = time.time()

        # HOLD: infer bo'lmagan frame'larda ham natijani ko'rsatamiz
        show_faces = last_faces if (time.time() - last_update) <= HOLD_SEC else []

        for (x1, y1, x2, y2, label, sim) in show_faces:
            cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
            cv2.putText(
                frame,
                f"{label} | {sim:.2f}",
                (x1, max(0, y1 - 8)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.65,
                (0, 255, 0),
                2
            )

        cv2.putText(frame, f"FPS: {fps:.1f} | Faces: {len(show_faces)}", (10, 30),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 2)

        cv2.imshow("Face Recognition (ArcFace) - press q", frame)
        if cv2.waitKey(1) & 0xFF in (ord('q'), ord('Q')):
            break

    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()

