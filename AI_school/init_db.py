import sqlite3
from pathlib import Path

DB_PATH = Path("school.db")
SCHEMA_PATH = Path("schema.sql")

def init_db():
    if not SCHEMA_PATH.exists():
        raise FileNotFoundError("schema.sql topilmadi. Avval schema.sql yarating.")

    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON;")

    schema = SCHEMA_PATH.read_text(encoding="utf-8")
    conn.executescript(schema)

    conn.commit()
    conn.close()
    print(f"✅ DB tayyor: {DB_PATH.resolve()}")

if __name__ == "__main__":
    init_db()