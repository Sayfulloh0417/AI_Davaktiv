import sqlite3
import numpy as np
from pathlib import Path

DB_PATH = Path("school.db")

def _connect():
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def add_student(full_name: str, class_name: str, student_code: str | None = None, photo_path: str | None = None) -> int:
    conn = _connect()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO students(full_name, class_name, student_code, photo_path)
        VALUES (?, ?, ?, ?)
        """,
        (full_name, class_name, student_code, photo_path),
    )
    student_id = cur.lastrowid
    conn.commit()
    conn.close()
    return int(student_id)

def save_embedding(student_id: int, embedding: np.ndarray, model_name: str = "ArcFace") -> int:
    """
    embedding: np.ndarray float32 shape (dim,)
    """
    emb = np.asarray(embedding, dtype=np.float32)
    blob = emb.tobytes()
    dim = int(emb.shape[0])

    conn = _connect()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO student_embeddings(student_id, embedding, model_name, dim)
        VALUES (?, ?, ?, ?)
        """,
        (student_id, blob, model_name, dim),
    )
    emb_id = cur.lastrowid
    conn.commit()
    conn.close()
    return int(emb_id)

def load_all_embeddings(model_name: str | None = None):
    """
    Return: list of (student_id, embedding_vector_np)
    """
    conn = _connect()
    cur = conn.cursor()

    if model_name:
        cur.execute(
            "SELECT student_id, embedding, dim FROM student_embeddings WHERE model_name = ?",
            (model_name,),
        )
    else:
        cur.execute("SELECT student_id, embedding, dim FROM student_embeddings")

    rows = cur.fetchall()
    conn.close()

    out = []
    for student_id, blob, dim in rows:
        vec = np.frombuffer(blob, dtype=np.float32)
        # dim tekshiruv
        if dim and vec.shape[0] != dim:
            vec = vec[:dim]
        out.append((int(student_id), vec))
    return out