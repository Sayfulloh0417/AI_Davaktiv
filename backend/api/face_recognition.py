# # face_recognition.py — SchoolGuard yuz tanish moduli
# # Buffalo_l (ArcFace + RetinaFace) modeli asosida qurilgan
# # RTX 4060 GPU da CUDAExecutionProvider orqali ishlaydi

# import cv2
# import numpy as np
# import pickle
# import os
# import time
# import logging
# from typing import Optional
# from insightface.app import FaceAnalysis
# from sqlalchemy.orm import Session

# logger = logging.getLogger(__name__)

# # ── Sozlamalar ─────────────────────────────────────────────────────────────
# # Quyidagi sozlamalar tizimning "sezgirligini" belgilaydi

# # Cosine o'xshashlik chegarasi: 0.0 (umuman o'xshash emas) — 1.0 (aynan bir xil)
# # 0.5 — sanoat standarti, lekin biz 0.45 ga tushiramiz
# # Sabab: yuqoridan pastga kamerada yuz biroz boshqacha ko'rinadi
# RECOGNITION_THRESHOLD = 0.45

# # Cooldown vaqti (soniyalarda): bir o'quvchi qayta tanilmasligi uchun
# # 5 daqiqa = 300 soniya — dars boshlanishida kifoya
# COOLDOWN_SECONDS = 300

# # Embedding fayli: o'quvchilar yuz izlari saqlanadigan joy
# EMBEDDINGS_FILE = os.path.join(
#     os.path.dirname(__file__), '..', 'data', 'face_embeddings.pkl'
# )


# class FaceRecognitionEngine:
#     """
#     Yuz tanish mexanizmi — Singleton pattern bilan.
    
#     Nima uchun Singleton? Chunki buffalo_l modeli GPU xotirasini egallaydi.
#     Agar har so'rovda yangi instance yaratilsa, xotira toshib ketadi.
#     Singleton — bu "faqat bitta nusxa bo'lsin" qoidasi.
    
#     Qanday ishlaydi:
#     1. O'quvchi fotosi → embedding (512 ta son)
#     2. Kamera kadri → embedding
#     3. Ikki embedding ni cosine distance bilan taqqoslash
#     4. Masofa threshold dan past → o'quvchi tanildi
#     """
    
#     _instance = None  # Singleton uchun yagona instance
    
#     def __new__(cls):
#         if cls._instance is None:
#             cls._instance = super().__new__(cls)
#             cls._instance._initialized = False
#         return cls._instance
    
#     def initialize(self):
#         """Modelni bir marta yuklaymiz — server ishga tushganda."""
#         if self._initialized:
#             return
            
#         logger.info("Buffalo_l modeli yuklanmoqda (RTX 4060)...")
        
#         # FaceAnalysis — InsightFace ning asosiy interfeysi
#         # allowed_modules: faqat kerakli modellarni yuklaymiz (tezlik uchun)
#         self.app = FaceAnalysis(
#             name='buffalo_l',
#             allowed_modules=['detection', 'recognition'],
#             providers=['CUDAExecutionProvider', 'CPUExecutionProvider']
#         )
        
#         # ctx_id=0 — birinchi GPU (RTX 4060)
#         # det_size=(640, 640) — katta o'lcham = aniqroq aniqlash
#         # Yuqoridan pastga kamera uchun 640x640 optimal
#         self.app.prepare(ctx_id=0, det_size=(640, 640))
        
#         # Embeddings — xotiradagi yuz izlar bazasi
#         # {student_id: numpy_array_512} formatida
#         self.embeddings: dict = {}
        
#         # Cooldown — so'nggi tanish vaqtlari
#         # {student_id: timestamp} formatida
#         self.cooldown: dict = {}
        
#         # Disk dan saqlangan embeddinglarni yuklaymiz
#         self._load_embeddings()
        
#         self._initialized = True
#         logger.info(f"Model tayyor! {len(self.embeddings)} ta o'quvchi bazada.")
    
#     def _load_embeddings(self):
#         """Disk dan embedding larni yuklaymiz."""
#         os.makedirs(os.path.dirname(EMBEDDINGS_FILE), exist_ok=True)
        
#         if os.path.exists(EMBEDDINGS_FILE):
#             with open(EMBEDDINGS_FILE, 'rb') as f:
#                 self.embeddings = pickle.load(f)
#             logger.info(f"{len(self.embeddings)} ta embedding yuklandi.")
#         else:
#             self.embeddings = {}
#             logger.info("Embedding fayli topilmadi — bo'sh baza bilan boshlaymiz.")
    
#     def _save_embeddings(self):
#         """Embeddinglarni diskka saqlaymiz."""
#         with open(EMBEDDINGS_FILE, 'wb') as f:
#             pickle.dump(self.embeddings, f)
    
#     def register_student(self, student_id: int, image_path: str) -> bool:
#         """
#         O'quvchini bazaga ro'yxatdan o'tkazish.
        
#         Bu jarayon qanday ishlaydi:
#         1. Fotoni o'qiymiz
#         2. Kadrdan yuz topamiz (RetinaFace)
#         3. Yuzdan 512 ta sonli vektor olamiz (ArcFace)
#         4. Vektori bazaga saqlaymiz
        
#         Kelajakda bu 1 foto o'rniga 3-5 foto qo'llab-quvvatlanadi
#         va embeddinglar o'rtacha qiymati olinadi (yanada aniqroq).
#         """
#         if not self._initialized:
#             self.initialize()
        
#         # Fotoni BGR formatda o'qiymiz (OpenCV standarti)
#         img = cv2.imread(image_path)
#         if img is None:
#             logger.error(f"Foto o'qilmadi: {image_path}")
#             return False
        
#         # Yuzlarni topamiz
#         faces = self.app.get(img)
        
#         if len(faces) == 0:
#             logger.warning(f"Fotoda yuz topilmadi: {image_path}")
#             return False
        
#         if len(faces) > 1:
#             # Bir nechta yuz bo'lsa, eng kattasini olamiz
#             # (odatda o'quvchi oldinda turadi)
#             faces = sorted(faces, key=lambda x: x.bbox[2] * x.bbox[3], reverse=True)
#             logger.warning(f"Fotoda {len(faces)} ta yuz topildi, eng kattasi olinmoqda.")
        
#         face = faces[0]
        
#         # Embedding — yuz "izi" (512 ta float son)
#         # Bu vektor har bir odam uchun noyob bo'ladi
#         embedding = face.normed_embedding  # Normalized (taqqoslash uchun)
        
#         # Bazaga saqlaymiz
#         self.embeddings[student_id] = embedding
#         self._save_embeddings()
        
#         logger.info(f"O'quvchi #{student_id} bazaga qo'shildi.")
#         return True
    
#     def identify_face(self, frame: np.ndarray) -> list[dict]:
#         """
#         Kadrdan barcha yuzlarni topib, kimligini aniqlaymiz.
        
#         Qaytaradigan natija:
#         [
#             {
#                 'student_id': 42,        # Tanilgan o'quvchi ID si
#                 'confidence': 0.87,      # 0-1 oralig'ida ishonchlilik
#                 'bbox': [x1,y1,x2,y2],   # Yuz joylashuvi (frontend uchun)
#                 'is_known': True          # Bazada bormi?
#             },
#             ...
#         ]
        
#         Cosine similarity haqida: ikki vektor orasidagi burchak kosinusi.
#         1.0 = to'liq bir xil, 0.0 = umuman o'xshash emas.
#         Bizning threshold = 0.45, ya'ni 45% dan yuqori o'xshashlik = bir odam.
#         """
#         if not self._initialized:
#             self.initialize()
        
#         if len(self.embeddings) == 0:
#             return []  # Baza bo'sh — hech kim tanilmaydi
        
#         results = []
        
#         # Kadrdan barcha yuzlarni topamiz
#         faces = self.app.get(frame)
        
#         for face in faces:
#             query_embedding = face.normed_embedding
            
#             # Barcha o'quvchilar bilan taqqoslaymiz
#             best_match_id = None
#             best_similarity = -1.0
            
#             for student_id, stored_embedding in self.embeddings.items():
#                 # Cosine similarity = dot product (normalized vektorlar uchun)
#                 # np.dot(a, b) = |a| * |b| * cos(theta)
#                 # Normalized bo'lgani uchun |a| = |b| = 1
#                 # Shuning uchun faqat np.dot(a, b) = cos(theta)
#                 similarity = float(np.dot(query_embedding, stored_embedding))
                
#                 if similarity > best_similarity:
#                     best_similarity = similarity
#                     best_match_id = student_id
            
#             # Threshold tekshiruvi
#             is_known = best_similarity >= RECOGNITION_THRESHOLD
            
#             result = {
#                 'student_id': best_match_id if is_known else None,
#                 'confidence': round(best_similarity, 4),
#                 'bbox': face.bbox.tolist(),
#                 'is_known': is_known
#             }
#             results.append(result)
        
#         return results
    
#     def should_log_attendance(self, student_id: int) -> bool:
#         """
#         Cooldown tekshiruvi — bir o'quvchini qayta yozmasligi uchun.
        
#         Tasavvur qiling: o'quvchi eshikdan o'tishda 3 soniya ko'rinadi.
#         25 fps * 3 sekund = 75 kadr — barchasi taniladi.
#         Cooldown bo'lmasa, 75 ta yozuv qoladi.
#         Cooldown bilan — faqat birinchi tanilish yoziladi.
#         """
#         now = time.time()
#         last_seen = self.cooldown.get(student_id, 0)
        
#         if now - last_seen > COOLDOWN_SECONDS:
#             self.cooldown[student_id] = now
#             return True
        
#         return False
    
#     def remove_student(self, student_id: int) -> bool:
#         """O'quvchini bazadan o'chiramiz (o'chirilganda yoki yangilaganda)."""
#         if student_id in self.embeddings:
#             del self.embeddings[student_id]
#             self._save_embeddings()
#             logger.info(f"O'quvchi #{student_id} bazadan o'chirildi.")
#             return True
#         return False
    
#     def get_stats(self) -> dict:
#         """Debug va monitoring uchun statistika."""
#         return {
#             'total_registered': len(self.embeddings),
#             'model': 'buffalo_l (ArcFace + RetinaFace)',
#             'threshold': RECOGNITION_THRESHOLD,
#             'cooldown_seconds': COOLDOWN_SECONDS,
#             'gpu': 'RTX 4060 (CUDAExecutionProvider)'
#         }


# # Global instance — import qilinganda bir marta yaratiladi
# face_engine = FaceRecognitionEngine()



import numpy as np
import time
import logging
import os

from insightface.app import FaceAnalysis

logger = logging.getLogger(__name__)

MATCH_THRESHOLD = 0.45
COOLDOWN_SECONDS = 300


def l2_normalize(x: np.ndarray) -> np.ndarray:
    x = x.astype(np.float32)
    return x / (np.linalg.norm(x) + 1e-9)


class FaceRecognitionEngine:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def initialize(self):
        if self._initialized:
            return

        logger.info("Buffalo_l modeli yuklanmoqda (RTX 4060 GPU)...")

        self.app = FaceAnalysis(
            name='buffalo_l',
            allowed_modules=['detection', 'recognition'],
            providers=['CUDAExecutionProvider', 'CPUExecutionProvider']
        )
        self.app.prepare(ctx_id=0, det_size=(640, 640))

        self.protos = None   # shape (N, 512) — N ta o'quvchi prototip vektori
        self.meta = []       # [(student_id, full_name, class_name), ...]
        self.cooldown = {}   # {student_id: last_seen_timestamp}

        self._load_prototypes_from_db()
        self._initialized = True
        logger.info(f"Model tayyor! {len(self.meta)} ta o'quvchi bazada.")

    def _load_prototypes_from_db(self):
        """
        schoolguard.db dagi face_embeddings jadvalidan
        barcha embeddinglarni o'qib, har o'quvchi uchun
        prototip vektor yaratadi.

        Bir o'quvchida bir nechta embedding bo'lsa,
        ularning o'rtacha vektori olinadi — bu bir foto
        bilan ham ishonchli ishlashni ta'minlaydi.
        """
        try:
            import sqlite3
            db_path = os.path.abspath(
                os.path.join(os.path.dirname(__file__), '..', 'schoolguard.db')
            )

            if not os.path.exists(db_path):
                logger.warning(f"DB topilmadi: {db_path}")
                return

            conn = sqlite3.connect(db_path)
            cur = conn.cursor()
            cur.execute("""
                SELECT s.id, s.full_name, s.position, fe.embedding
                FROM face_embeddings fe
                JOIN employees s ON s.id = fe.employee_id
                WHERE s.is_active = 1
                ORDER BY s.id
            """)
            rows = cur.fetchall()
            conn.close()

            if not rows:
                logger.info("face_embeddings jadvali bo'sh.")
                return

            by_sid = {}
            info = {}

            for sid, full_name, class_name, blob in rows:
                vec = np.frombuffer(blob, dtype=np.float32).copy()
                vec = l2_normalize(vec)
                by_sid.setdefault(sid, []).append(vec)
                info[sid] = (full_name, class_name or '')

            protos_list = []
            meta_list = []

            for sid in sorted(by_sid.keys()):
                arr = np.stack(by_sid[sid], axis=0)
                # O'rtacha vektor — bir nechta fotoning "yig'indisi"
                proto = l2_normalize(arr.mean(axis=0))
                protos_list.append(proto)
                full_name, class_name = info[sid]
                meta_list.append((sid, full_name, class_name))

            self.protos = np.stack(protos_list).astype(np.float32)
            self.meta = meta_list
            logger.info(f"{len(self.meta)} ta o'quvchi prototip yuklandi.")

        except Exception as e:
            logger.error(f"Prototip yuklash xatosi: {e}")

    def reload_prototypes(self):
        """Yangi foto yuklanganida server restart qilmasdan yangilaydi."""
        self._load_prototypes_from_db()
        logger.info(f"Prototiplar yangilandi: {len(self.meta)} ta o'quvchi.")

    def register_student(self, student_id: int, image_path: str) -> bool:
        """
        Foto yuklanganida chaqiriladi.
        InsightFace yuzni topadi, ArcFace 512 ta sonli
        vektor yaratadi, L2 normalizatsiya qilinadi,
        va schoolguard.db ga BLOB sifatida saqlanadi.
        """
        if not self._initialized:
            self.initialize()

        import cv2
        import sqlite3

        img = cv2.imread(image_path)
        if img is None:
            logger.error(f"Foto o'qilmadi: {image_path}")
            return False

        faces = self.app.get(img)
        if not faces:
            logger.warning(f"Fotoda yuz topilmadi: {image_path}")
            return False

        # Bir nechta yuz bo'lsa eng kattasini olamiz
        best = max(faces, key=lambda f: (f.bbox[2]-f.bbox[0]) * (f.bbox[3]-f.bbox[1]))
        emb = l2_normalize(best.embedding.astype(np.float32))
        blob = emb.tobytes()

        db_path = os.path.abspath(
            os.path.join(os.path.dirname(__file__), '..', 'schoolguard.db')
        )
        conn = sqlite3.connect(db_path)
        try:
            # Eski embeddingni o'chirib yangisini saqlaymiz
            conn.execute("DELETE FROM face_embeddings WHERE employee_id = ?", (student_id,))
            conn.execute(
                """INSERT INTO face_embeddings(employee_id, embedding, quality_score, created_at)
                   VALUES (?, ?, ?, datetime('now'))""",
                (student_id, blob, float(best.det_score))
            )
            conn.commit()
            logger.info(f"O'quvchi #{student_id} embedding saqlandi.")
        finally:
            conn.close()

        # Xotiradagi prototiplarni darhol yangilaymiz
        self.reload_prototypes()
        return True

    def identify_face(self, frame: np.ndarray) -> list:
        """
        Kadrdan barcha yuzlarni topib kimligini aniqlaymiz.

        Asosiy hiyla: protos @ emb — bu matritsa ko'paytmasi.
        Barcha N ta o'quvchi bilan taqqoslash bitta operatsiyada
        bajariladi, for loop yo'q — GPU da juda tez ishlaydi.
        """
        if not self._initialized:
            self.initialize()

        if self.protos is None or len(self.meta) == 0:
            return []

        faces = self.app.get(frame)
        results = []

        for face in faces:
            emb = l2_normalize(face.embedding.astype(np.float32))

            # Matritsa ko'paytmasi — barcha prototiplar bilan bir vaqtda
            sims = self.protos @ emb
            idx = int(np.argmax(sims))
            best_sim = float(sims[idx])

            sid, full_name, class_name = self.meta[idx]
            is_known = best_sim >= MATCH_THRESHOLD

            results.append({
                'student_id': sid if is_known else None,
                'full_name': full_name if is_known else "Noma'lum",
                'confidence': round(best_sim, 4),
                'bbox': face.bbox.tolist(),
                'is_known': is_known
            })

        return results

    def should_log_attendance(self, student_id: int) -> bool:
        """
        5 daqiqa ichida bir o'quvchi faqat bir marta yozilsin.
        O'quvchi eshikdan o'tishda 3 soniya ko'rinadi:
        25fps x 3s = 75 kadr — cooldownsiz 75 ta yozuv qoladi.
        """
        now = time.time()
        last = self.cooldown.get(student_id, 0)
        if now - last > COOLDOWN_SECONDS:
            self.cooldown[student_id] = now
            return True
        return False

    def remove_student(self, student_id: int):
        """O'quvchi o'chirilganda embeddingni bazadan ham o'chiradi."""
        import sqlite3
        db_path = os.path.abspath(
            os.path.join(os.path.dirname(__file__), '..', 'schoolguard.db')
        )
        conn = sqlite3.connect(db_path)
        conn.execute("DELETE FROM face_embeddings WHERE employee_id = ?", (student_id,))
        conn.commit()
        conn.close()
        self.reload_prototypes()

    def get_stats(self) -> dict:
        return {
            'total_registered': len(self.meta),
            'model': 'buffalo_l (ArcFace + RetinaFace)',
            'threshold': MATCH_THRESHOLD,
            'cooldown_seconds': COOLDOWN_SECONDS,
        }


# Global instance — bir marta yaratiladi, hamma joyda ishlatiladi
face_engine = FaceRecognitionEngine()