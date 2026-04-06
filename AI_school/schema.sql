-- Students: o‘quvchi ma’lumotlari
CREATE TABLE IF NOT EXISTS students (
    student_id     INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name      TEXT NOT NULL,
    class_name     TEXT NOT NULL,
    student_code   TEXT UNIQUE,                -- ixtiyoriy (maktab ID)
    photo_path     TEXT,                       -- rasm fayl yo‘li (tavsiya)
    created_at     TEXT DEFAULT (datetime('now')),
    updated_at     TEXT DEFAULT (datetime('now'))
);

-- Parents: ota-ona
CREATE TABLE IF NOT EXISTS parents (
    parent_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name      TEXT NOT NULL,
    phone          TEXT NOT NULL UNIQUE
);

-- Student-Parent bog‘lanishi (1 yoki 2 ta ota-ona qo‘yish mumkin)
CREATE TABLE IF NOT EXISTS student_parent (
    student_id     INTEGER NOT NULL,
    parent_id      INTEGER NOT NULL,
    priority       INTEGER DEFAULT 1,          -- 1: birinchi, 2: ikkinchi
    PRIMARY KEY (student_id, parent_id),
    FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
    FOREIGN KEY (parent_id)  REFERENCES parents(parent_id)  ON DELETE CASCADE
);

-- Embeddings: o‘quvchining biometrik vektorlari
CREATE TABLE IF NOT EXISTS student_embeddings (
    emb_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id     INTEGER NOT NULL,
    embedding      BLOB NOT NULL,              -- float32 bytes
    model_name     TEXT DEFAULT 'ArcFace',     -- yoki FaceNet
    dim            INTEGER DEFAULT 512,
    created_at     TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE
);

-- Attendance: kelish/ketish loglari
CREATE TABLE IF NOT EXISTS attendance_logs (
    log_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id     INTEGER NOT NULL,
    event_type     TEXT NOT NULL,              -- IN / OUT
    confidence     REAL,
    camera_id      TEXT,
    ts             TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE
);

-- SMS log
CREATE TABLE IF NOT EXISTS sms_logs (
    sms_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id     INTEGER,
    phone          TEXT NOT NULL,
    message        TEXT NOT NULL,
    status         TEXT NOT NULL,              -- SENT / FAILED
    ts             TEXT DEFAULT (datetime('now')),
    provider_resp  TEXT,
    FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE SET NULL
);

-- Indexlar (tezlik uchun)
CREATE INDEX IF NOT EXISTS idx_embeddings_student_id
ON student_embeddings(student_id);

CREATE INDEX IF NOT EXISTS idx_attendance_student_ts
ON attendance_logs(student_id, ts);