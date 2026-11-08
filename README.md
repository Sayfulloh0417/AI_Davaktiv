<div align="center">

# 🛡️ DavAktiv_AI

### Yuz tanish texnologiyasi asosida xodimlar davomatini avtomatlashtirish tizimi

**Davlat aktivlarini boshqarish tashkiloti (DavAktiv)** uchun ishlab chiqilgan

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.135-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-CRA-61DAFB?logo=react&logoColor=black)
![InsightFace](https://img.shields.io/badge/InsightFace-ArcFace-FF6F00)
![OpenCV](https://img.shields.io/badge/OpenCV-YuNet-5C3EE8?logo=opencv&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-DB-003B57?logo=sqlite&logoColor=white)
![Telegram](https://img.shields.io/badge/Telegram-Bot-26A5E4?logo=telegram&logoColor=white)

</div>

---

## 📑 Mundarija

1. [Loyiha haqida](#-loyiha-haqida)
2. [Asosiy imkoniyatlar](#-asosiy-imkoniyatlar)
3. [Skrinshotlar](#-skrinshotlar)
4. [Texnologiyalar](#-texnologiyalar)
5. [Tizim arxitekturasi](#-tizim-arxitekturasi)
6. [AI pipeline: yuz qanday taniladi](#-ai-pipeline-yuz-qanday-taniladi)
7. [Ma'lumotlar oqimi: kameradan ekrangacha](#-malumotlar-oqimi-kameradan-ekrangacha)
8. [Noma'lum shaxslarni aniqlash mantiqi](#-nomalum-shaxslarni-aniqlash-mantiqi)
9. [Ma'lumotlar bazasi](#-malumotlar-bazasi)
10. [Backend API](#-backend-api)
11. [Frontend](#-frontend)
12. [Telegram bildirishnomalari](#-telegram-bildirishnomalari)
13. [AI agent (Gemini)](#-ai-agent-gemini)
14. [Loyiha tuzilmasi](#-loyiha-tuzilmasi)
15. [O'rnatish va ishga tushirish](#-ornatish-va-ishga-tushirish)
16. [Konfiguratsiya (.env)](#-konfiguratsiya-env)
17. [Server va infratuzilma](#-server-va-infratuzilma)
18. [Xavfsizlik](#-xavfsizlik)
19. [Branch strategiyasi](#-branch-strategiyasi)
20. [Yo'l xaritasi](#-yol-xaritasi)
21. [Muallif](#-muallif)

---

## 📌 Loyiha haqida

**DavAktiv_AI** — tashkilot xodimlarining ishga kelish va ketish vaqtini **qo'l tegizmasdan, kartochka va parolsiz** qayd etadigan tizim.

Kirish va chiqish eshiklariga o'rnatilgan IP-kameralar real vaqt rejimida video oqimini uzatadi. Backend har bir kadrda yuzni topadi, uni bazadagi xodimlarning yuz "izlari" (embedding) bilan solishtiradi va natijani darhol:

- 💾 ma'lumotlar bazasiga yozadi,
- 🖥️ veb-panelga (WebSocket orqali) yuboradi,
- 📲 Telegram kanaliga rasm bilan xabar qiladi.

### Qanday muammoni hal qiladi?

| Muammo (an'anaviy usul) | DavAktiv_AI yechimi |
|---|---|
| Qog'oz jurnal, qo'lda imzo | Avtomatik qayd, inson aralashuvisiz |
| Kartochka boshqa odamga berilishi mumkin | Yuzni almashtirib bo'lmaydi |
| Kechikishlarni hisoblash qiyin | `Kechikdi` holati avtomatik belgilanadi |
| Begona shaxslar nazoratsiz | Noma'lum yuzlar rasmi bilan qayd etiladi |
| Hisobot tayyorlash uchun soatlab vaqt | Davr bo'yicha hisobot va CSV eksport bir tugmada |

---

## ✨ Asosiy imkoniyatlar

- 🎥 **Ikki kamera**: kirish (`Keldi`) va chiqish (`Ketdi`) uchun alohida RTSP kameralar, test uchun kompyuter web-kamerasi.
- 🧠 **Real-time yuz tanish**: YuNet (detection) + ArcFace (recognition), 512 o'lchamli embedding.
- ⏱️ **Davomat holati**: `Vaqtida`, `Kechikdi`, `Erta ketdi` — har bir xodimning ish vaqtiga qarab avtomatik.
- 🚫 **Noma'lum shaxslar**: bazada yo'q odamlar alohida jurnalga rasmi bilan tushadi.
- 🔁 **Takroriy yozuvlardan himoya**: bir xodim bir kamerada 3 daqiqada bir marta qayd etiladi.
- 🖥️ **Veb-panel**: statistika kartalari, jonli kamera, davomat jurnali, kelmaganlar ro'yxati, hisobotlar.
- 🌐 **3 til**: O'zbekcha, Русский, English. **Light / Dark** mavzu.
- 🔍 **Rasmni kattalashtirish**: ilovadagi istalgan rasm bosilganda to'liq ekranda ochiladi.
- 📲 **Telegram kanal**: har bir hodisa kamera kadri va bazadagi rasm bilan birga.
- 📊 **Hisobotlar**: davr bo'yicha grafik, davomat foizi, CSV yuklab olish.
- 🤖 **AI agent**: Gemini API orqali davomat haqida tabiiy tilda savol-javob.
- 🔐 **JWT autentifikatsiya** va rollar (super-admin, admin, operator).

---

## 🖼️ Skrinshotlar

> Rasmlar `docs/screenshots/` papkasida saqlanadi.

| Bosh sahifa (Dashboard) | Davomat jurnali |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Davomat jurnali](docs/screenshots/journal.png) |

| Hodisa tafsiloti (kadr + baza rasmi) | Telegram kanal |
|---|---|
| ![Log oynasi](docs/screenshots/log-modal.png) | ![Telegram](docs/screenshots/telegram.png) |

---

## 🧰 Texnologiyalar

| Qatlam | Texnologiya | Vazifasi |
|---|---|---|
| **Backend** | Python 3.12, FastAPI, Uvicorn | REST API, WebSocket, kamera oqimlari, biznes mantiq |
| **ORM / DB** | SQLAlchemy 2, SQLite (`davaktiv.db`) | Xodimlar, embeddinglar, davomat loglari, foydalanuvchilar |
| **Face detection** | OpenCV YuNet (`face_detection_yunet_2023mar.onnx`) | Kamera kadrida yuz va 5 ta nuqtani (ko'z, burun, og'iz) topish |
| **Face recognition** | InsightFace `buffalo_l` → ArcFace `w600k_r50` | Yuzdan 512 o'lchamli embedding olish |
| **Ro'yxatga olish** | InsightFace SCRFD (`det_10g`) + ArcFace | Xodim rasmidan embedding yaratish |
| **Inference** | ONNX Runtime (CPU yoki CUDA) | Modellarni ishga tushirish |
| **Video** | OpenCV + FFmpeg (RTSP) | Hikvision kameralardan kadr olish |
| **Frontend** | React.js, React Router, Recharts | Veb-panel, grafiklar |
| **i18n** | O'z i18n moduli (uz / ru / en) | Ko'p tillilik |
| **Real-time** | WebSocket (`/ws/notifications`) | Yangi hodisalarni panelga darhol yetkazish |
| **Auth** | JWT (python-jose), bcrypt (passlib) | Kirish va ruxsatlar |
| **Bildirishnoma** | Telegram Bot API | Kanalga rasmli xabarlar |
| **AI agent** | Google Gemini API | Davomat bo'yicha savol-javob |
| **Versiya nazorati** | Git + GitHub | `main` / `develop` / `feature/*` |

---

## 🏗️ Tizim arxitekturasi

```mermaid
flowchart LR
    subgraph CAM["📷 Kameralar (LAN)"]
        C1["Kirish kamerasi<br/>Hikvision RTSP"]
        C2["Chiqish kamerasi<br/>Hikvision RTSP"]
    end

    subgraph BE["⚙️ Backend — FastAPI"]
        CAP["Capture thread'lar<br/>(har kamera uchun)"]
        W["AI worker'lar<br/>YuNet + ArcFace"]
        IDX[("Embedding indeksi<br/>(xotirada)")]
        LOG["Davomat yozish<br/>_save_and_notify"]
        API["REST API"]
        WS["WebSocket<br/>/ws/notifications"]
        AG["AI agent<br/>/api/agent/chat"]
    end

    DB[("🗄️ SQLite<br/>davaktiv.db")]
    FS[("🖼️ static/snapshots<br/>kadrlar")]
    FE["🖥️ Frontend — React<br/>Dashboard, Jurnal, Hisobot"]
    TG["📲 Telegram kanal"]
    GM["🤖 Gemini API"]

    C1 --> CAP
    C2 --> CAP
    CAP --> W
    IDX --> W
    W --> LOG
    LOG --> DB
    LOG --> FS
    LOG --> WS
    LOG --> TG
    DB --> IDX
    DB --> API
    API <--> FE
    WS --> FE
    FS --> FE
    FE --> AG
    AG --> DB
    AG <--> GM
```

**Asosiy g'oya:** AI qismi alohida servis emas, backend ichida fon thread'larida ishlaydi. Har bir kamera uchun ikkita thread bor: biri kadr oladi (`_capture_loop`), ikkinchisi oxirgi kadrni tahlil qiladi (`_worker`). Shu sababli kamera uzilsa ham API ishlashda davom etadi, kamera esa 5 soniyada qayta ulanadi.

---

## 🧠 AI pipeline: yuz qanday taniladi

### 1. Xodimni ro'yxatga olish (bir marta)

```mermaid
flowchart LR
    A["Admin xodim rasmini<br/>yuklaydi (jpg/png)"] --> B["SCRFD det_10g<br/>yuzni topadi"]
    B --> C["Eng katta yuz tanlanadi"]
    C --> D["ArcFace w600k_r50<br/>512 o'lchamli vektor"]
    D --> E["L2 normalizatsiya"]
    E --> F[("face_embeddings<br/>BLOB, 2048 bayt")]
    F --> G["Kamera indeksi darhol<br/>qayta yuklanadi<br/>(restartsiz)"]
```

### 2. Real vaqtda tanish (har bir kadr)

```mermaid
flowchart TD
    K["Kamera kadri (BGR)"] --> Y["YuNet: yuz qutisi + 5 nuqta"]
    Y --> S{"Yuz ≥ 40 px?"}
    S -- yo'q --> X["O'tkazib yuboriladi"]
    S -- ha --> AL["5 nuqta bo'yicha tekislash<br/>112×112 (ArcFace standarti)"]
    AL --> EM["ArcFace → embedding (512)"]
    EM --> M["Cosine o'xshashlik<br/>protos @ emb (barcha xodimlar bir vaqtda)"]
    M --> T{"o'xshashlik ≥ 0.45?"}
    T -- ha --> KN["✅ Xodim tanildi"]
    T -- yo'q --> UN["❔ Noma'lum nomzod"]
    KN --> CD{"3 daqiqalik cooldown<br/>o'tganmi?"}
    CD -- ha --> SV["Bazaga yozish + xabar"]
    UN --> UQ["Noma'lum tasdiqlash mantiqi<br/>(pastda batafsil)"]
```

### AI parametrlari

| Parametr | Qiymat | Ma'nosi |
|---|---|---|
| `MATCH_THRESHOLD` | `0.45` | Cosine o'xshashlik chegarasi (`.env` dan o'zgartiriladi) |
| Embedding o'lchami | `512` float32 | ArcFace `w600k_r50` chiqishi |
| Tekislash | 5 nuqta → `112×112` | ArcFace standart koordinatalari |
| Prototip | O'rtacha vektor | Xodimda bir nechta rasm bo'lsa, ularning o'rtachasi olinadi |
| YuNet `score_threshold` | `0.55` | Yuz topish ishonchi |
| Detector kirish o'lchami | `320×320` | Tezlik va aniqlik muvozanati |
| Takroriy qayd cooldown | `180 s` | Bir xodim, bir kamera |
| Bazadagi cooldown | `180 s` | Bir xodim, bir yo'nalish |

### Taxminiy tezlik

| Bosqich | CPU (i3-8100) | GPU (CUDA) |
|---|---|---|
| RTSP kadr olish | 30–80 ms | 30–80 ms |
| YuNet detection | 20–50 ms | 20–50 ms |
| ArcFace embedding | 80–200 ms | 10–30 ms |
| Taqqoslash (N xodim) | < 5 ms | < 5 ms |
| **Jami (bir yuz)** | **~0.2–0.3 s** | **~0.1 s** |

> Ikkala kamera bitta ArcFace modelini birgalikda ishlatadi — bu 4 GB RAM'li serverda xotirani tejaydi.

---

## 🔄 Ma'lumotlar oqimi: kameradan ekrangacha

```mermaid
sequenceDiagram
    autonumber
    participant Cam as 📷 Kamera
    participant W as ⚙️ AI worker
    participant DB as 🗄️ SQLite
    participant API as 🌐 FastAPI
    participant FE as 🖥️ Frontend
    participant TG as 📲 Telegram

    Cam->>W: RTSP kadr
    W->>W: YuNet + ArcFace + taqqoslash
    W->>DB: attendance_logs ga yozuv (status, aniqlik, kadr yo'li)
    W->>W: Kadr va yuz rasmi static/snapshots ga saqlanadi
    W->>API: POST /api/notify (hodisa)
    API-->>FE: WebSocket /ws/notifications
    FE->>API: GET /api/attendance/today
    API->>DB: SELECT
    DB-->>API: bugungi holat
    API-->>FE: JSON (statistika, jurnal, noma'lumlar)
    W->>TG: sendPhoto (kamera kadri + baza rasmi + matn)
```

### Frontend'ga qaytadigan natija (namuna)

`GET /api/attendance` — har bir hodisa:

```json
{
  "id": 42,
  "employee_id": 1,
  "is_known": true,
  "full_name": "Qalandarov Sayfulloh",
  "position": "IT Manager",
  "direction": "IN",
  "status": "late",
  "confidence": 0.817,
  "camera_id": "cam_in",
  "snapshot_path": "/static/snapshots/20261108_203954_238386_1_face.jpg",
  "frame_path": "/static/snapshots/20261108_203954_238386_1_frame.jpg",
  "bbox": [214, 120, 372, 318],
  "timestamp": "2026-11-08T20:39:54"
}
```

`GET /api/attendance/today` — bosh sahifa uchun umumiy holat:

```json
{
  "date": "2026-11-08",
  "total": 2, "present": 0, "late": 2, "absent": 0,
  "unknown_count": 1,
  "unknown": [ { "...": "noma'lum shaxslar loglari" } ],
  "employees": [
    {
      "employee_id": 1, "full_name": "Qalandarov Sayfulloh", "position": "IT Manager",
      "state": "late", "arrived_at": "2026-11-08T18:28:24", "left_at": null,
      "expected_arrival_time": "09:00", "expected_departure_time": "18:00",
      "employee_id_number": "1", "phone": "…", "photo_path": "/ai-photos/emp_1_….png"
    }
  ]
}
```

### Davomat holati qanday aniqlanadi

| Yo'nalish | Shart | Holat |
|---|---|---|
| Kirish | kelgan vaqt ≤ `expected_arrival_time` | ✅ `Vaqtida` |
| Kirish | kelgan vaqt > `expected_arrival_time` | ⚠️ `Kechikdi` |
| Chiqish | ketgan vaqt < `expected_departure_time` | ⏳ `Erta ketdi` |
| Chiqish | ketgan vaqt ≥ `expected_departure_time` | ✅ `Vaqtida` |
| — | bugun kirish yozuvi yo'q | ❌ `Kelmadi` |

---

## 🚫 Noma'lum shaxslarni aniqlash mantiqi

Oddiy yondashuvda xodim kameraga yaqinlashayotganda (yuz hali kichik yoki burilgan) tizim uni avval "Noma'lum" deb yozadi, bir soniyadan keyin esa tanib, yana yozadi. DavAktiv_AI bunga yo'l qo'ymaydi:

```mermaid
flowchart TD
    A["Yuz noma'lum<br/>(o'xshashlik < 0.45)"] --> Q{"Sifat filtri:<br/>≥60 px, ishonch ≥0.70,<br/>yuz nuqtalari kadr ichida,<br/>kameraga qaragan"}
    Q -- o'tmadi --> Z["Yozilmaydi"]
    Q -- o'tdi --> P["Kuzatuvga olinadi<br/>(IoU ≥ 0.3 bo'yicha kuzatiladi)"]
    P --> N{"Eng yuqori o'xshashlik<br/>≥ 0.37?"}
    N -- ha: xodimga o'xshaydi --> SLOW["2.5 s kutiladi"]
    N -- yo'q: aniq begona --> FAST["0.8 s kutiladi"]
    SLOW --> KN{"Shu joyda xodim<br/>tanildimi?"}
    FAST --> KN
    KN -- ha --> CANCEL["❌ Bekor qilinadi<br/>(bu xodim edi)"]
    KN -- yo'q --> DUP{"3 daqiqa ichida<br/>shu yuz yozilganmi?"}
    DUP -- ha --> Z
    DUP -- yo'q --> LOG["✅ Eng sifatli kadr bilan<br/>'Noma'lum' log yoziladi"]
```

| Parametr | Qiymat | Vazifasi |
|---|---|---|
| `UNKNOWN_FAST_SEC` | `0.8 s` | Aniq begona yuz uchun kutish |
| `UNKNOWN_SLOW_SEC` | `2.5 s` | Xodimga o'xshagan yuz uchun kutish |
| `UNKNOWN_MIN_FRAMES` | `3` | Kamida shuncha kadrda noma'lum bo'lishi |
| `NEAR_MATCH_MARGIN` | `0.08` | "O'xshash" zona: 0.37–0.45 |
| `SAME_FACE_IOU` | `0.3` | Ikki quti bitta yuz hisoblanishi uchun |
| `UNKNOWN_CACHE_TTL` | `180 s` | Bir noma'lum yuz qayta yozilmaydigan vaqt |

Natija: bir kadrda bir nechta odam bo'lsa ham har biri alohida kuzatiladi. Xodim yonida turgan begona odam to'g'ri "Noma'lum" bo'lib qayd etiladi, xodimning o'zi esa "Noma'lum" bo'lib qolmaydi.

---

## 🗄️ Ma'lumotlar bazasi

```mermaid
erDiagram
    EMPLOYEES ||--o{ FACE_EMBEDDINGS : "yuz izlari"
    EMPLOYEES ||--o{ ATTENDANCE_LOGS : "kelish-ketish"

    EMPLOYEES {
        int id PK
        string full_name
        string employee_id_number "unique"
        string position
        string phone
        string expected_arrival_time "09:00"
        string expected_departure_time "18:00"
        string photo_path
        datetime face_updated_at
        bool face_update_required
        bool is_active "soft delete"
        datetime created_at
    }
    FACE_EMBEDDINGS {
        int id PK
        int employee_id FK
        blob embedding "512 x float32"
        float quality_score
        datetime created_at
    }
    ATTENDANCE_LOGS {
        int id PK
        int employee_id FK "noma'lum uchun NULL"
        bool is_known
        string camera_id "cam_in / cam_out"
        enum direction "IN / OUT"
        enum status "on_time / late / early_leave"
        float confidence
        string snapshot_path "yuz crop"
        string frame_path "quti chizilgan kadr"
        string bbox "JSON"
        datetime timestamp
    }
    USERS {
        int id PK
        string full_name
        string email "unique"
        string hashed_password "bcrypt"
        enum role "super_admin / admin / operator"
        bool is_active
        datetime created_at
    }
```

- **Soft delete:** xodim o'chirilganda `is_active = 0` bo'ladi, davomat tarixi saqlanib qoladi. Shu xodim raqami bilan qayta qo'shilsa, xodim qayta faollashtiriladi.
- **Embedding** xodim o'chirilganda bazadan ham o'chadi va kamera indeksi darhol yangilanadi.

---

## 🌐 Backend API

Interaktiv hujjat: `http://<server>:8000/docs` (Swagger UI).

### Autentifikatsiya — `/api/auth`

| Metod | Endpoint | Tavsif |
|---|---|---|
| `POST` | `/api/auth/login` | Email + parol → JWT token |
| `POST` | `/api/auth/setup-super-admin` | Birinchi ishga tushirishda super-admin yaratish (`.env` dan) |
| `POST` | `/api/auth/create-admin` | Yangi admin/operator (faqat super-admin) |

### Xodimlar — `/api/employees`

| Metod | Endpoint | Tavsif |
|---|---|---|
| `GET` | `/api/employees` | Faol xodimlar ro'yxati |
| `POST` | `/api/employees` | Yangi xodim (o'chirilgan raqam qayta kiritilsa — qayta faollashtiriladi) |
| `GET` | `/api/employees/{id}` | Bitta xodim |
| `PUT` | `/api/employees/{id}` | Tahrirlash |
| `DELETE` | `/api/employees/{id}` | Soft delete + embeddingni o'chirish |
| `POST` | `/api/employees/{id}/photo` | Rasm yuklash → embedding yaratish → kamera indeksini yangilash |

### Davomat — `/api/attendance`

| Metod | Endpoint | Tavsif |
|---|---|---|
| `GET` | `/api/attendance?date_from&date_to&employee_id&limit` | Hodisalar ro'yxati |
| `GET` | `/api/attendance/today` | Bugungi statistika, xodimlar holati, noma'lumlar |
| `GET` | `/api/attendance/late` | Kechikkanlar |
| `GET` | `/api/attendance/report` | Davr bo'yicha hisobot (kelgan / kechikkan kunlar) |
| `DELETE` | `/api/attendance/clear?kind=all\|known\|unknown` | Jurnalni tozalash (faqat admin) |

### Kamera — `/api/camera`

| Metod | Endpoint | Tavsif |
|---|---|---|
| `GET` | `/api/camera/list` | Kameralar ro'yxati |
| `POST` | `/api/camera/start` · `/stop` | Kameralarni ishga tushirish / to'xtatish |
| `GET` | `/api/camera/status` | Holat va yuklangan embeddinglar soni |
| `GET` | `/api/camera/snapshot/{cam_in\|cam_out}` | AI qutilari chizilgan jonli kadr (JPEG) |
| `WS` | `/api/camera/stream/{cam_in\|cam_out}` | Kadr + aniqlangan yuzlar oqimi |

### Boshqa

| Metod | Endpoint | Tavsif |
|---|---|---|
| `POST` | `/api/agent/chat` | AI agentga savol |
| `WS` | `/ws/notifications` | Real-time hodisalar |
| `POST` | `/api/notify` | Ichki: AI worker → WebSocket |
| `GET` | `/health` | Sog'liq tekshiruvi |
| `GET` | `/static/...`, `/ai-photos/...` | Kadrlar va xodim rasmlari |

---

## 🖥️ Frontend

```mermaid
flowchart TD
    L["🔐 Login"] --> LY["Layout<br/>(yashirin sidebar, til, mavzu, soat)"]
    LY --> D["🏠 Bosh sahifa"]
    LY --> E["👥 Xodimlar"]
    LY --> A["🕒 Davomat"]
    LY --> R["📊 Hisobotlar"]

    D --> D1["Statistika kartalari<br/>(bosilsa filtr)"]
    D --> D2["Jonli kameralar"]
    D --> D3["Bugungi noma'lum shaxslar"]
    D --> D4["Davomat jurnali<br/>Hammasi / Vaqtida / Kechikkan / Kelmagan"]
    E --> E1["Qo'shish, tahrirlash, o'chirish, rasm yuklash"]
    A --> A1["Sana va xodim bo'yicha filtr"]
    R --> R1["Grafik + jadval + CSV"]
```

| Sahifa | Nima ko'rsatadi |
|---|---|
| **Bosh sahifa** | Jami / Vaqtida / Kechikkan / Kelmagan / Noma'lum kartalari; kirish va chiqish kameralari jonli; bugungi noma'lum shaxslar; har bir kirish-chiqish alohida qator bo'lgan davomat jurnali; kelmaganlar ro'yxati (telefon, xodim raqami, ish vaqti, oxirgi kelgan sana) |
| **Xodimlar** | Xodim kartalari (rasm, lavozim, ish vaqti, "Yuz tanishga tayyor" belgisi), qidiruv |
| **Davomat** | Davr va xodim bo'yicha barcha hodisalar, faqat kechikkanlar filtri |
| **Hisobotlar** | Kelgan va kechikkan kunlar grafigi, davomat foizi, CSV yuklab olish |

**UX tafsilotlari:**
- Har bir log qatorida xodim avatari o'rnida **kamera olgan crop rasm** turadi; hisobotda — bazadagi rasm.
- Istalgan rasm bosilsa, **to'liq ekranda** ochiladi (`ImageLightbox`).
- Log bosilsa — kadr (quti va ism bilan) va bazadagi rasm yonma-yon ko'rsatiladi.
- Yangi hodisa WebSocket orqali kelib, sahifa **o'zi yangilanadi**.

---

## 📲 Telegram bildirishnomalari

Har bir hodisada kanalga bitta xabar yuboriladi: chapda kamera olgan yuz, o'ngda bazadagi rasm.

```text
✅ Qalandarov Sayfulloh ishga KELDI
🏢 Tashkilot: DavAktiv
💼 Lavozim: IT Manager
🕐 Vaqt: 20:39
🎯 Aniqlik: 81.7%
```

Tilni `.env` dagi `BOT_LANG` (`uz` / `ru` / `en`) belgilaydi.

---

## 🤖 AI agent (Gemini)

Agent har bir savolda bazadan **joriy holatni** o'qiydi va Gemini'ga kontekst sifatida beradi:

| Kontekst | Manba |
|---|---|
| Jami faol xodimlar | `employees` |
| Bugun kelgan / ketganlar, davomat foizi | `attendance_logs` |
| Kechikkanlar ro'yxati (09:00 dan keyin) | `attendance_logs` |
| Kelmaganlar ro'yxati | `employees` − bugungi kirishlar |
| Oxirgi 5 ta hodisa | `attendance_logs` |

Namuna savollar: *"Bugun kim kechikdi?"*, *"Sayfulloh keldimi?"*, *"Bugungi davomat foizi qancha?"*

| Sozlama | Qiymat |
|---|---|
| Model | `gemini-3.1-flash-lite` |
| `temperature` | `0.3` |
| `maxOutputTokens` | `512` |
| Qayta urinish | 503 da 3 marta |
| Javob tili | O'zbek |

---

## 📁 Loyiha tuzilmasi

```text
AI_Davaktiv/
├── backend/
│   ├── main.py                    # FastAPI app, routerlar, WebSocket, kameralarni ishga tushirish
│   ├── run_dev.sh / start.sh / stop.sh
│   ├── requirements.txt           # GPU (CUDA) uchun
│   ├── requirements-server.txt    # CPU server uchun (NVIDIA paketlarisiz)
│   ├── api/
│   │   ├── auth.py                # Login, adminlar
│   │   ├── employees.py           # Xodimlar CRUD, rasm yuklash
│   │   ├── attendance.py          # Jurnal, bugungi holat, hisobot, tozalash
│   │   ├── camera.py              # Kameralar, AI worker'lar, Telegram, snapshot
│   │   ├── face_recognition.py    # Rasmdan embedding yaratish (ro'yxatga olish)
│   │   └── agent.py               # Gemini AI agent
│   ├── core/
│   │   ├── config.py              # Sozlamalar (.env)
│   │   ├── database.py            # SQLAlchemy engine / session
│   │   ├── security.py            # bcrypt, JWT
│   │   ├── dependencies.py        # get_current_user
│   │   └── i18n.py                # Backend tarjimalari (Telegram, xabarlar)
│   ├── models/                    # Employee, FaceEmbedding, AttendanceLog, User
│   └── static/snapshots/          # Hodisa kadrlari (git'ga kirmaydi)
├── frontend/
│   └── src/
│       ├── App.js                 # Routing
│       ├── api.js · config.js · live.js
│       ├── i18n/                  # uz / ru / en lug'atlari
│       ├── components/            # Layout, CameraPanel, LogModal, ClearLogsButton, ImageLightbox, ui
│       └── pages/                 # Login, Dashboard, Employees, Attendance, Reports
└── AI_Davaktiv/
    ├── ai_models/                 # face_detection_yunet_2023mar.onnx
    └── photos/                    # Xodim rasmlari (git'ga kirmaydi)
```

---

## 🚀 O'rnatish va ishga tushirish

### Talablar

| Komponent | Minimal |
|---|---|
| OS | Ubuntu 22.04+ (Windows ham ishlaydi) |
| Python | 3.11 – 3.12 |
| Node.js | 18+ |
| RAM | 4 GB |
| CPU | 4 yadro (GPU ixtiyoriy) |
| Tarmoq | Kameralar bilan bitta LAN |

### 1. Backend

```bash
git clone <repo-url> AI_Davaktiv
cd AI_Davaktiv
python3 -m venv venv && source venv/bin/activate

# GPU (NVIDIA CUDA) bo'lsa:
pip install -r backend/requirements.txt
# Faqat CPU (server):
pip install -r backend/requirements-server.txt

nano backend/.env                        # pastdagi "Konfiguratsiya" jadvali bo'yicha to'ldiring
cd backend && bash run_dev.sh            # http://0.0.0.0:8000
```

InsightFace `buffalo_l` modellari birinchi ishga tushishda `~/.insightface/models/` ga avtomatik yuklanadi. YuNet modeli `AI_Davaktiv/ai_models/` da bo'lishi kerak.

### 2. Birinchi admin

```bash
curl -X POST http://localhost:8000/api/auth/setup-super-admin
```

### 3. Frontend

```bash
cd frontend
npm install --legacy-peer-deps
npm start                                # http://localhost:3000
```

### 4. Birinchi xodim

1. Panelga kiring → **Xodimlar** → **Yangi xodim**.
2. Aniq, old tomondan olingan rasm yuklang (yorug' joyda).
3. Karta ustida **"Yuz tanishga tayyor"** belgisi chiqadi — kamera xodimni darhol taniy boshlaydi.

> 💡 Aniqlik pastroq bo'lsa (≈ 45–55%), xodimni **o'sha kamera oldida** olingan rasm bilan qayta ro'yxatdan o'tkazing.

---

## ⚙️ Konfiguratsiya (.env)

| O'zgaruvchi | Namuna | Tavsif |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./davaktiv.db` | Ma'lumotlar bazasi |
| `SECRET_KEY` | `<uzun tasodifiy satr>` | JWT imzosi |
| `SUPER_ADMIN_EMAIL` | `admin@davaktiv.uz` | Birinchi admin |
| `SUPER_ADMIN_PASSWORD` | `<kuchli parol>` | Birinchi admin paroli |
| `CAMERA_IN_SOURCE` | `rtsp` yoki `webcam` | Kirish kamerasi manbasi |
| `CAMERA_IN_RTSP` | `rtsp://user:pass@<ip>:554/Streaming/Channels/101` | Kirish kamerasi |
| `CAMERA_OUT_RTSP` | `rtsp://user:pass@<ip>:554/Streaming/Channels/101` | Chiqish kamerasi |
| `WEBCAM_INDEX` | `0` | Test uchun web-kamera |
| `MATCH_THRESHOLD` | `0.45` | Tanish chegarasi |
| `TELEGRAM_BOT_TOKEN` | `<BotFather token>` | Telegram bot |
| `TELEGRAM_CHANNEL_ID` | `-100…` | Kanal ID |
| `BOT_LANG` | `uz` | Telegram xabarlari tili |
| `GEMINI_API_KEY` | `<Google AI Studio>` | AI agent |
| `API_BASE_URL` | `http://localhost:8000` | Ichki notify manzili |
| `CORS_ORIGINS` | `http://localhost:3000` | Ruxsat etilgan frontend manzillari |

> ⚠️ `.env`, `*.db`, rasmlar va kadrlar `.gitignore` orqali repozitoriyga kirmaydi.

---

## 🖧 Server va infratuzilma

```mermaid
flowchart LR
    subgraph LAN["DavAktiv lokal tarmog'i"]
        GW["Kerio Control<br/>gateway"]
        S["🖥️ Ubuntu server<br/>backend :8000<br/>frontend :3000"]
        K1["📷 Kirish kamerasi"]
        K2["📷 Chiqish kamerasi"]
        U1["👤 Xodim / HR<br/>brauzer"]
    end
    REM["👨‍💻 Administrator<br/>(uzoqdan)"]
    TGc["📲 Telegram"]

    K1 -- RTSP --> S
    K2 -- RTSP --> S
    U1 -- HTTP --> S
    S --> GW --> TGc
    REM -. "SSH / VPN" .-> S
```

| Qism | Hozirgi holat |
|---|---|
| Server | HP Desktop Pro G2, Intel i3-8100, 4 GB RAM, Ubuntu 26.04 |
| Inference | ONNX Runtime CPU (`requirements-server.txt`), Python 3.12 (`uv`) |
| Kod yetkazish | `rsync` / `git pull` |
| Uzoqdan boshqarish | SSH (+ VS Code Remote-SSH) |

---

## 🔐 Xavfsizlik

- **JWT** token har bir API so'rovida tekshiriladi; parollar **bcrypt** bilan saqlanadi.
- **Rollar:** `super_admin` (adminlar yaratadi), `admin` (jurnallarni tozalay oladi), `operator`.
- **CORS** faqat `localhost`, lokal tarmoq (`10.x`, `192.168.x`) va VPN (`100.x`) manzillariga ruxsat beradi.
- Maxfiy ma'lumotlar (tokenlar, kamera parollari, API kalitlari) faqat `.env` da.
- Yuz rasmlari va embeddinglar faqat tashkilot serverida saqlanadi, tashqi servisga yuborilmaydi (Telegram kanaldan tashqari).

---

## 🌿 Branch strategiyasi

```mermaid
gitGraph
    commit id: "init"
    branch develop
    checkout develop
    commit id: "employees model"
    branch feature/face-recognition
    checkout feature/face-recognition
    commit id: "ArcFace pipeline"
    commit id: "unknown logic"
    checkout develop
    merge feature/face-recognition
    checkout main
    merge develop tag: "release"
```

| Branch | Vazifasi |
|---|---|
| `main` | Ishlab chiqarish (production) — serverda ishlaydigan versiya |
| `develop` | Ishlab chiqish, sinov |
| `feature/*` | Yangi funksiyalar, `develop` ga birlashtiriladi |

---

## 🗺️ Yo'l xaritasi

- [x] Yuz tanish (YuNet + ArcFace), ikki kamera
- [x] Davomat holatlari: vaqtida / kechikdi / erta ketdi / kelmadi
- [x] Noma'lum shaxslar, double logging himoyasi
- [x] Veb-panel, 3 til, light/dark, rasmni kattalashtirish
- [x] Telegram kanal xabarlari
- [x] Hisobotlar va CSV eksport
- [x] Gemini AI agent (backend)
- [ ] `systemd` xizmatlari — 24/7 avtomatik ishga tushish
- [ ] VPN orqali uzoqdan kirish
- [ ] Avtomatik deploy (`git pull` + restart)
- [ ] Xodim uchun bir nechta rasm (turli burchaklar)
- [ ] AI agent chat vidjeti frontendda
- [ ] PostgreSQL ga o'tish (xodimlar soni ko'payganda)

---

## 👤 Muallif

**Qalandarov Sayfulloh** — Samarqand davlat universiteti, Dasturiy injiniring

<div align="center">

*DavAktiv_AI — vaqtni tejaydi, nazoratni kuchaytiradi.*

</div>
