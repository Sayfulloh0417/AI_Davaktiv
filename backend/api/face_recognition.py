# face_recognition.py — DavAktiv_AI: xodim rasmidan yuz embeddingini yaratish
import logging
import sqlite3
import threading

import cv2
import numpy as np
import onnxruntime as ort

from core.config import settings

logger = logging.getLogger(__name__)


def l2_normalize(x) -> np.ndarray:
    x = np.asarray(x, dtype=np.float32)
    return x / (np.linalg.norm(x) + 1e-9)


def onnx_providers() -> list:
    """GPU (CUDA) bo'lsa uni, bo'lmasa CPU ni ishlatadi."""
    if "CUDAExecutionProvider" in ort.get_available_providers():
        return ["CUDAExecutionProvider", "CPUExecutionProvider"]
    return ["CPUExecutionProvider"]


class FaceRegistry:
    """Xodim rasmidagi yuzni topadi va embeddingni davaktiv.db ga yozadi."""

    def __init__(self):
        self._app = None
        self._lock = threading.Lock()

    def _get_app(self):
        # Model faqat birinchi rasm yuklanganda yuklanadi (RAM tejaladi)
        with self._lock:
            if self._app is None:
                from insightface.app import FaceAnalysis
                logger.info("Ro'yxatga olish modeli (buffalo_l) yuklanmoqda...")
                app = FaceAnalysis(
                    name="buffalo_l",
                    allowed_modules=["detection", "recognition"],
                    providers=onnx_providers(),
                )
                app.prepare(ctx_id=0, det_size=(640, 640))
                self._app = app
            return self._app

    def register_employee(self, employee_id: int, image_path: str) -> float:
        """
        Rasmdan eng katta yuzni topib, 512 o'lchamli embeddingni saqlaydi.
        Muvaffaqiyatda yuz aniqlash ishonchini qaytaradi, xatoda ValueError.
        """
        img = cv2.imread(image_path)
        if img is None:
            raise ValueError("Rasm o'qilmadi. Boshqa rasm yuklang")

        faces = self._get_app().get(img)
        if not faces:
            raise ValueError("Rasmda yuz topilmadi. Aniqroq rasm yuklang")

        best = max(faces, key=lambda f: (f.bbox[2] - f.bbox[0]) * (f.bbox[3] - f.bbox[1]))
        emb = l2_normalize(best.embedding)
        score = float(best.det_score)

        conn = sqlite3.connect(str(settings.backend_db_path))
        try:
            conn.execute("DELETE FROM face_embeddings WHERE employee_id = ?", (employee_id,))
            conn.execute(
                "INSERT INTO face_embeddings (employee_id, embedding, quality_score, created_at) "
                "VALUES (?, ?, ?, datetime('now', 'localtime'))",
                (employee_id, emb.tobytes(), score),
            )
            conn.commit()
        finally:
            conn.close()

        logger.info(f"Xodim #{employee_id} embeddingi saqlandi (ishonch {score:.2f})")
        return score

    def remove_employee(self, employee_id: int) -> None:
        """Xodim o'chirilganda uning embeddingini ham o'chiradi."""
        conn = sqlite3.connect(str(settings.backend_db_path))
        try:
            conn.execute("DELETE FROM face_embeddings WHERE employee_id = ?", (employee_id,))
            conn.commit()
        finally:
            conn.close()


face_registry = FaceRegistry()