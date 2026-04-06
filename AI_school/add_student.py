import sqlite3
from pathlib import Path
from datetime import datetime

DB_PATH = Path("school.db")
REPORT_PATH = Path("students_report.txt")

SCHEMA_SQL = """
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS students (
    student_id     INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name      TEXT NOT NULL,
    class_name     TEXT NOT NULL,
    student_code   TEXT UNIQUE,
    photo_path     TEXT,
    created_at     TEXT DEFAULT (datetime('now')),
    updated_at     TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS student_embeddings (
    emb_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id     INTEGER NOT NULL,
    embedding      BLOB NOT NULL,
    model_name     TEXT DEFAULT 'ArcFace',
    dim            INTEGER DEFAULT 512,
    created_at     TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_embeddings_student_id
ON student_embeddings(student_id);
"""

def connect_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.executescript(SCHEMA_SQL)
    conn.commit()
    return conn

def make_unique_code(conn: sqlite3.Connection, code: str | None) -> str | None:
    """Agar code takror bo‘lsa, avtomatik _2, _3 qo‘shib unik qiladi."""
    if not code:
        return None
    base = code.strip()
    cur = conn.cursor()
    cur.execute("SELECT 1 FROM students WHERE student_code=? LIMIT 1", (base,))
    if cur.fetchone() is None:
        return base

    i = 2
    while True:
        cand = f"{base}_{i}"
        cur.execute("SELECT 1 FROM students WHERE student_code=? LIMIT 1", (cand,))
        if cur.fetchone() is None:
            return cand
        i += 1

def add_student(conn: sqlite3.Connection, full_name: str, class_name: str, student_code: str | None, photo_path: str | None) -> int:
    code = make_unique_code(conn, student_code)
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO students(full_name, class_name, student_code, photo_path, updated_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (full_name, class_name, code, photo_path, datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
    )
    conn.commit()
    return int(cur.lastrowid)

def export_students_report(conn: sqlite3.Connection) -> None:
    cur = conn.cursor()
    cur.execute("""
        SELECT student_id, full_name, class_name, student_code, photo_path, created_at
        FROM students
        ORDER BY student_id ASC
    """)
    rows = cur.fetchall()

    lines = []
    lines.append("STUDENTS REPORT (auto-generated)\n")
    lines.append("------------------------------------------------------------\n")
    lines.append(f"Total students: {len(rows)}\n\n")

    for sid, name, cls, code, ppath, created in rows:
        lines.append(
            f"ID: {sid} | Name: {name} | Class: {cls} | Code: {code or '-'} | Photo: {ppath or '-'} | Created: {created}\n"
        )

    REPORT_PATH.write_text("".join(lines), encoding="utf-8")

def main():
    # === Siz kiritadigan ma’lumotlar ===
    full_name = input("O‘quvchi ism-sharifi: ").strip()
    class_name = input("Sinf (masalan 7-A): ").strip()
    student_code = input("Student code (ixtiyoriy): ").strip() or None
    photo_path = input("Photo path (masalan photos/aziz.jpg): ").strip() or None

    if not full_name or not class_name:
        print("❌ Ism va sinf bo‘sh bo‘lmasin.")
        return

    # photo_path mavjudligini xohlasangiz tekshirib qo‘yamiz (majburiy emas)
    if photo_path and not Path(photo_path).exists():
        print(f"⚠️ Ogohlantirish: rasm topilmadi: {photo_path}")
        print("   Baribir student DBga qo‘shiladi, keyin pathni to‘g‘rilaysiz.")

    conn = connect_db()

    student_id = add_student(conn, full_name, class_name, student_code, photo_path)

    # reportni yangilash
    export_students_report(conn)

    # qo‘shilgan student_code ni ko‘rsatish (unik bo‘lib qolgan bo‘lishi mumkin)
    cur = conn.cursor()
    cur.execute("SELECT student_code FROM students WHERE student_id=?", (student_id,))
    real_code = cur.fetchone()[0]

    conn.close()

    print(f"✅ Databasega saqlandi. student_id={student_id} | student_code={real_code or '(bo‘sh)'}")
    print(f"📄 Report yangilandi: {REPORT_PATH.resolve()}")

if __name__ == "__main__":
    main()