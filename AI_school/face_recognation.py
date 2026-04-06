import cv2
import sqlite3
import time
import numpy as np
from pathlib import Path
from insightface.app import FaceAnalysis
import threading

DB_PATH = Path("/home/uzb/schoolguard/backend/schoolguard.db")
MATCH_THRESHOLD = 0.45
SMALL_W, SMALL_H = 640, 360
CAM_W, CAM_H = 1280, 720

# Threading uchun global o‘zgaruvchilar
current_frame = None
frame_lock = threading.Lock()
detected_faces = []
faces_lock = threading.Lock()
is_running = True

def l2_normalize(x: np.ndarray) -> np.ndarray:
    x = x.astype(np.float32)
    return x / (np.linalg.norm(x) + 1e-9)

def load_student_prototypes():
    if not DB_PATH.exists():
        print(f"❌ DB topilmadi: {DB_PATH}")
        return None, []

    conn = sqlite3.connect(str(DB_PATH))
    cur = conn.cursor()
    cur.execute("""
        SELECT s.id, s.full_name, s.class_name, e.embedding_data
        FROM face_embeddings e
        JOIN students s ON s.id = e.student_id
        ORDER BY s.id
    """)
    rows = cur.fetchall()
    conn.close()

    if not rows:
        return None, []

    by_sid = {}
    info = {}

    for sid, name, cls, blob in rows:
        vec = np.frombuffer(blob, dtype=np.float32)
        vec = l2_normalize(vec)

        by_sid.setdefault(sid, []).append(vec)
        info[sid] = (name, cls)

    protos = []
    meta = []
    for sid in sorted(by_sid.keys()):
        arr = np.stack(by_sid[sid], axis=0)
        proto = l2_normalize(arr.mean(axis=0))
        protos.append(proto)

        name, cls = info[sid]
        meta.append((sid, name, cls))

    return np.stack(protos).astype(np.float32), meta

def match_embedding(emb: np.ndarray, protos: np.ndarray, meta):
    emb = l2_normalize(emb)
    sims = protos @ emb 
    idx = int(np.argmax(sims))
    best_sim = float(sims[idx])

    sid, name, cls = meta[idx]
    if best_sim >= MATCH_THRESHOLD:
        return True, name, cls, best_sim
    return False, "Unknown", "", best_sim

def face_recognition_worker(protos, meta):
    global current_frame, detected_faces, is_running
    
    # GPU da ishga tushirish (CUDAExecutionProvider) va ctx_id=0 qilib GPU ni tanlash
    app = FaceAnalysis(name="buffalo_l", providers=["CUDAExecutionProvider", "CPUExecutionProvider"])
    app.prepare(ctx_id=0, det_size=(192, 192))
    
    while is_running:
        with frame_lock:
            frame = current_frame.copy() if current_frame is not None else None
        
        if frame is None:
            time.sleep(0.01)
            continue
            
        frame_small = cv2.resize(frame, (SMALL_W, SMALL_H))
        H, W = frame.shape[:2]
        sx = W / SMALL_W
        sy = H / SMALL_H
        
        faces = app.get(frame_small)
        
        results = []
        for f in faces:
            x1, y1, x2, y2 = f.bbox.astype(int)
            x1, x2 = int(x1 * sx), int(x2 * sx)
            y1, y2 = int(y1 * sy), int(y2 * sy)
            
            emb = f.embedding.astype(np.float32)
            ok_m, name, cls, sim = match_embedding(emb, protos, meta)
            label = f"{name} ({cls})" if ok_m else "Unknown"
            
            results.append((x1, y1, x2, y2, label, sim))
            
        with faces_lock:
            detected_faces = results
            
        # Tizimni haddan tashqari zo‘riqtirmaslik uchun qisqa tanaffus
        time.sleep(0.01)

def main():
    global current_frame, is_running, detected_faces
    
    cv2.setNumThreads(1)

    protos, meta = load_student_prototypes()
    if protos is None or not meta:
        print("❌ DB da embedding yo‘q.")
        return

    print("🔽 Face Recognition orqa fonda ishga tushyapti...")
    
    # Orqa fonda ishlovchi thread ni yaratish
    worker_thread = threading.Thread(target=face_recognition_worker, args=(protos, meta))
    worker_thread.start()

    cap = cv2.VideoCapture(0, cv2.CAP_V4L2)
    if not cap.isOpened():
        print("❌ Kamera ochilmadi.")
        is_running = False
        worker_thread.join()
        return

    cap.set(cv2.CAP_PROP_FRAME_WIDTH, CAM_W)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, CAM_H)

    prev = time.time()
    print("✅ Kamera ishlayapti. (Chiqlsh uchun 'q' ni bosing)")

    while True:
        ok, frame = cap.read()
        if not ok:
            break

        now = time.time()
        fps = 1.0 / (now - prev) if now != prev else 0.0
        prev = now

        # Asosiy kadrni xavfsiz tarzda orqa fon thread'iga uzatamiz
        with frame_lock:
            current_frame = frame.copy()

        # Orqa fondan yuz ma'lumotlarini olamiz
        with faces_lock:
            show_faces = detected_faces.copy()

        # Natijalarni ekranga chizish
        for (x1, y1, x2, y2, label, sim) in show_faces:
            cv2.rectangle(frame, (x1+3, y1+3), (x2+3, y2+3), (0, 255, 0), 2)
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

    is_running = False
    cap.release()
    cv2.destroyAllWindows()
    worker_thread.join()

if __name__ == "__main__":
    main()