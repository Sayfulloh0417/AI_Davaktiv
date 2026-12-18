<div align="center">

# DavAktiv_AI

### Yuz tanish asosida xodimlar davomatini avtomatik yurituvchi tizim

Kameradan o'tgan xodim o'zi tanib olinadi, kelish va ketish vaqti qayd etiladi, xabar esa veb-panelga va Telegram kanaliga darhol yetib boradi.

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.135-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![InsightFace](https://img.shields.io/badge/InsightFace-ArcFace-FF6F00)
![OpenCV](https://img.shields.io/badge/OpenCV-YuNet-5C3EE8?logo=opencv&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-DB-003B57?logo=sqlite&logoColor=white)
![Telegram](https://img.shields.io/badge/Telegram-Bot-26A5E4?logo=telegram&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-AI_agent-8E75B2)

</div>

---

## Mundarija

1. [Loyiha haqida](#1-loyiha-haqida)
2. [Asosiy imkoniyatlar](#2-asosiy-imkoniyatlar)
3. [Ekran ko'rinishlari](#3-ekran-korinishlari)
4. [Texnologiyalar](#4-texnologiyalar)
5. [Tizim arxitekturasi](#5-tizim-arxitekturasi)
6. [Yuz qanday taniladi](#6-yuz-qanday-taniladi)
7. [Davomat qoidalari](#7-davomat-qoidalari)
8. [Noma'lum shaxslar](#8-nomalum-shaxslar)
9. [Ma'lumotlar bazasi](#9-malumotlar-bazasi)
10. [Backend API](#10-backend-api)
11. [Frontend](#11-frontend)
12. [Telegram bildirishnomalari](#12-telegram-bildirishnomalari)
13. [AI agent](#13-ai-agent)
14. [Loyiha tuzilmasi](#14-loyiha-tuzilmasi)
15. [O'rnatish va ishga tushirish](#15-ornatish-va-ishga-tushirish)
16. [Sozlamalar (.env)](#16-sozlamalar-env)
17. [Kameralarni ulash](#17-kameralarni-ulash)
18. [Serverga joylashtirish](#18-serverga-joylashtirish)
19. [Xavfsizlik va shaxsiy ma'lumotlar](#19-xavfsizlik-va-shaxsiy-malumotlar)
20. [Tez-tez uchraydigan muammolar](#20-tez-tez-uchraydigan-muammolar)
21. [Git va ishlab chiqish tartibi](#21-git-va-ishlab-chiqish-tartibi)
22. [Hozirgi cheklovlar va rejalar](#22-hozirgi-cheklovlar-va-rejalar)
23. [Muallif](#23-muallif)

---

## 1. Loyiha haqida

**DavAktiv_AI** tashkilot xodimlarining ishga kelishi va ketishini **kartochkasiz, parolsiz va qo'l tekkizmasdan** qayd etadigan tizim. Kirish va chiqish eshiklariga IP-kameralar o'rnatiladi. Dastur kameradan kelayotgan videoni kadrma-kadr ko'radi, yuzni topadi va uni bazadagi xodimlarning yuz "izlari" bilan solishtiradi. Natija:

- ma'lumotlar bazasiga yoziladi,
- veb-panelga bir zumda (WebSocket orqali) yuboriladi,
- Telegram kanaliga yuz rasmi bilan xabar bo'lib tushadi.

Tizim faqat taniqli xodimlarni emas, **begona (noma'lum) shaxslarni** ham qayd etadi: ularning rasmi saqlanadi va kanalga yuboriladi.

### Qanday muammoni hal qiladi

| An'anaviy usul | DavAktiv_AI |
|---|---|
| Qog'oz jurnal, qo'lda imzo | Davomat avtomatik yoziladi |
| Kartochkani boshqa odamga berib yuborish mumkin | Yuzni boshqa odamga o'tkazib bo'lmaydi |
| Kechikishni qo'lda hisoblash kerak | Kechikish va erta ketish avtomatik belgilanadi |
| Begona odam kirsa, bilinmaydi | Noma'lum shaxs rasmi bilan qayd etiladi va xabar beriladi |
| Hisobot tayyorlash uzoq vaqt oladi | Davr bo'yicha hisobot bir tugmada chiqadi |
| Rahbar "bugun kim kelmadi?" deb so'rashi kerak | Bosh sahifada ko'rinib turadi, AI agentdan ham so'rash mumkin |

---

## 2. Asosiy imkoniyatlar

| Yo'nalish | Nima qiladi |
|---|---|
| **Yuz tanish** | Kameradan yuzni topadi, 512 o'lchamli embedding hosil qiladi, bazadagi xodimlar bilan solishtiradi |
| **Ikki kamera** | Kirish kamerasi "keldi", chiqish kamerasi "ketdi" deb yozadi |
| **Holatlar** | Vaqtida, kechikdi, erta ketdi. Kelmaganlar alohida hisoblanadi |
| **Noma'lum shaxslar** | Tanilmagan yuz rasmi bilan jurnalga yoziladi va Telegramga yuboriladi |
| **Jonli panel** | Yangi yozuv sahifani yangilamasdan paydo bo'ladi (WebSocket) |
| **Xodimlar boshqaruvi** | Xodim qo'shish, tahrirlash, o'chirish, yuz rasmini yuklash |
| **Davomat jurnali** | Filtrlar (hammasi, vaqtida, kechikkan, kelmagan), yozuv tafsiloti, jurnalni tozalash |
| **Hisobotlar** | Tanlangan davr bo'yicha davomat ma'lumotlari |
| **Telegram** | Xodim va noma'lum shaxs haqida rasmli xabar, tilni tanlash mumkin |
| **AI agent** | Gemini asosida chat: "bugun kim kechikdi?" kabi savollarga bazadagi ma'lumot bo'yicha javob beradi |
| **Ko'p tillilik** | Interfeys o'zbek, rus va ingliz tillarida |
| **Mavzu** | Yorug' va qorong'i rejim |
| **Kirish** | JWT orqali login, rollar: SUPER_ADMIN va admin |

---

## 3. Ekran ko'rinishlari

### Bosh sahifa

Yuqorida besh ko'rsatkich: jami xodimlar, vaqtida kelganlar, kechikkanlar, kelmaganlar, noma'lum shaxslar. Pastda kameralar paneli, bugungi noma'lum shaxslar ro'yxati va davomat jurnali.

![Bosh sahifa](docs/screenshots/dashboard.png)

### Davomat jurnali

Har bir xodim uchun kelish vaqti, holati va yuz aniqligi (moslik foizi) ko'rsatiladi. Rasm sifatida kamera olgan yuz saqlanadi.

![Davomat jurnali](docs/screenshots/journal.png)

### Yozuv tafsiloti

Bitta yozuvni ochganda yuz rasmi va yuz belgilangan to'liq kadr ko'rinadi.

![Yozuv tafsiloti](docs/screenshots/log-modal.png)

### Telegram xabari

Kanalga yuz rasmi, vaqt va aniqlik foizi bilan xabar tushadi.

![Telegram xabari](docs/screenshots/telegram.png)

---

## 4. Texnologiyalar

| Qatlam | Texnologiya | Vazifasi |
|---|---|---|
| Backend | Python 3.12, FastAPI, Uvicorn | REST API va WebSocket |
| Ma'lumotlar bazasi | SQLite, SQLAlchemy | Xodimlar, yuz izlari, davomat yozuvlari |
| Yuzni topish | YuNet (OpenCV), InsightFace `det_10g` | Kadrdan yuzni ajratish |
| Yuzni tanish | InsightFace `buffalo_l` (ArcFace `w600k_r50`) | 512 o'lchamli embedding |
| Hisoblash | onnxruntime (CPU yoki GPU) | Modellarni ishga tushirish |
| Video | OpenCV, RTSP | Kameradan oqim olish |
| Frontend | React 19 (Create React App), React Router 7, Axios | Veb-panel |
| Tillar | i18next | O'zbek, rus, ingliz tili |
| Xabarlar | Telegram Bot API | Kanalga bildirishnoma |
| AI agent | Google Gemini API | Savol-javob |
| Autentifikatsiya | JWT | Login va rollar |
| Masofadan kirish | Tailscale (server uchun) | Tashqaridan xavfsiz ulanish |

---

## 5. Tizim arxitekturasi

![Tizim arxitekturasi](docs/architecture.svg)

Tizim uch qismdan iborat:

1. **Kameralar** video oqimini RTSP orqali yuboradi.
2. **Backend** videoni qayta ishlaydi, yuzni taniydi, davomatni hisoblaydi va natijani bazaga, panelga va Telegramga tarqatadi.
3. **Frontend** natijani ko'rsatadi va administratorga xodimlarni boshqarish imkonini beradi.

### Xodim kameradan o'tganda nima bo'ladi

```mermaid
sequenceDiagram
    autonumber
    participant K as Kamera
    participant B as Backend
    participant D as Baza (SQLite)
    participant F as Veb-panel
    participant T as Telegram

    K->>B: Video kadri (RTSP)
    B->>B: Yuzni topish va embedding hisoblash
    B->>B: Bazadagi xodimlar bilan solishtirish
    alt Moslik 0.45 va undan yuqori
        B->>D: Davomat yozuvi (xodim, holat, aniqlik, rasm)
    else Moslik past
        B->>D: Noma'lum shaxs yozuvi (rasm bilan)
    end
    B-->>F: WebSocket orqali yangi hodisa
    B-->>T: Rasmli xabar (alohida oqimda)
    F->>F: Jadval va ko'rsatkichlar yangilanadi
```

---

## 6. Yuz qanday taniladi

![Davomatni aniqlash jarayoni](docs/attendance-flow.svg)

### Bosqichlar

| # | Bosqich | Tavsif |
|---|---|---|
| 1 | Kadr olish | Kamera oqimidan navbatdagi kadr o'qiladi |
| 2 | Yuzni topish | YuNet va InsightFace detektori kadrdagi yuzlarni topadi |
| 3 | Tekislash | Yuz 112×112 o'lchamga ArcFace standartidagi besh nuqta bo'yicha keltiriladi |
| 4 | Embedding | ArcFace modeli yuzdan 512 sonli "iz" chiqaradi |
| 5 | Solishtirish | Iz bazadagi barcha xodimlar izlari bilan taqqoslanadi (kosinus o'xshashligi) |
| 6 | Qaror | Eng yaxshi moslik `0.45` dan yuqori bo'lsa, xodim tanildi. Aks holda noma'lum |
| 7 | Takrorni to'xtatish | Bir xodim uchun 30 soniya ichida takroriy yozuv qilinmaydi |
| 8 | Yozish va xabar | Baza, panel va Telegram |

### Xodimning yuz izi qachon olinadi

Administrator xodimni qo'shganda yoki rasmini yangilaganda (`POST /api/employees/{id}/photo`) rasmdan yuz topiladi va embedding bazaga saqlanadi. Bitta xodimda bir nechta iz bo'lishi mumkin, bu turli burchak va yorug'likda tanishni yaxshilaydi. Har bir izning sifat bahosi (`quality_score`) ham saqlanadi.

### Moslik chegarasi

| MATCH_THRESHOLD | Ta'siri |
|---|---|
| Past (masalan 0.35) | Ko'proq tanishadi, lekin boshqa odamni xodim deb adashish xavfi ortadi |
| **0.45 (hozirgi)** | O'rtacha muvozanat |
| Yuqori (masalan 0.55) | Xato tanish kamayadi, lekin xodim ba'zan tanilmay qolishi mumkin |

Qiymat `.env` faylida o'zgartiriladi.

---

## 7. Davomat qoidalari

### Yo'nalish

| Kamera | Yo'nalish | Bazadagi qiymat |
|---|---|---|
| Kirish kamerasi | Keldi | `IN` |
| Chiqish kamerasi | Ketdi | `OUT` |

### Holatlar

```mermaid
flowchart TD
    A["Yuz taniladi"] --> B{"Qaysi kamera?"}
    B -->|"Kirish"| C{"Vaqt kutilgan vaqtdan keyinmi? (standart 09:00)"}
    C -->|"Ha"| D["late: Kechikdi"]
    C -->|"Yo'q"| E["on_time: Vaqtida"]
    B -->|"Chiqish"| F{"Vaqt 18:00 dan oldinmi?"}
    F -->|"Ha"| G["early_leave: Erta ketdi"]
    F -->|"Yo'q"| H["Odatdagi chiqish"]
```

| Holat | Bazadagi nomi | Qachon |
|---|---|---|
| Vaqtida | `on_time` | Kutilgan vaqtgacha kirdi |
| Kechikdi | `late` | Kutilgan vaqtdan keyin kirdi |
| Erta ketdi | `early_leave` | Kutilgan ketish vaqtidan oldin chiqdi |
| Kelmadi | bazada saqlanmaydi | Bugun hech qanday "keldi" yozuvi yo'q. Panelda hisoblab chiqariladi |

Kutilgan kelish va ketish vaqti **har bir xodim uchun alohida** belgilanadi (`expected_arrival_time`, `expected_departure_time`). Qiymat berilmasa, 09:00 va 18:00 ishlatiladi.

### Bir kunda bir necha marta o'tish

Odam kun davomida bir necha marta kirib-chiqishi mumkin, bazada hammasi alohida yozuv bo'lib saqlanadi. Bosh sahifadagi `GET /api/attendance/today` esa har bir xodim uchun **birinchi kirish** va **oxirgi chiqish** ni qaytaradi, shuning uchun jadval toza ko'rinadi.

---

## 8. Noma'lum shaxslar

Yuz topildi, lekin hech bir xodimga mos kelmadi (moslik 0.45 dan past). Bunda:

1. Yozuv `is_known = false` bilan bazaga yoziladi, yuz rasmi va kadr saqlanadi.
2. Bosh sahifadagi "Bugungi noma'lum shaxslar" ro'yxatida ko'rinadi, ko'rsatkich oshadi.
3. Telegram kanaliga rasm, vaqt va aniqlik foizi bilan xabar yuboriladi.
4. Telegram spami bo'lmasligi uchun xabarlar orasida pauza bor (yo'nalish bo'yicha alohida hisoblanadi).

Bir xil yuzning kadrlar orasida takror sanalmasligi uchun yuzlar IoU (qutilarning ustma-ust tushishi) bo'yicha kuzatiladi.

---

## 9. Ma'lumotlar bazasi

SQLite, fayl: `backend/davaktiv.db`.

```mermaid
erDiagram
    USERS {
        int id PK
        string email
        string password_hash
        string role
    }
    EMPLOYEES {
        int id PK
        string full_name
        string employee_id_number
        string position
        string phone
        string expected_arrival_time
        string expected_departure_time
        string photo_path
        datetime face_updated_at
        bool face_update_required
        bool is_active
        datetime created_at
    }
    FACE_EMBEDDINGS {
        int id PK
        int employee_id FK
        blob embedding
        float quality_score
        datetime created_at
    }
    ATTENDANCE_LOGS {
        int id PK
        int employee_id FK
        bool is_known
        string camera_id
        string direction
        string status
        float confidence
        string snapshot_path
        string frame_path
        string bbox
        datetime timestamp
    }
    EMPLOYEES ||--o{ FACE_EMBEDDINGS : "yuz izlari"
    EMPLOYEES |o--o{ ATTENDANCE_LOGS : "davomat"
```

### Jadvallar

| Jadval | Vazifasi |
|---|---|
| `users` | Panelga kiruvchi administratorlar va ularning rollari |
| `employees` | Xodimlar: ism, lavozim, telefon, kutilgan vaqtlar, rasm, faolligi |
| `face_embeddings` | Har bir xodimning yuz izlari (ikkilik ko'rinishda) va sifat bahosi |
| `attendance_logs` | Har bir kirish va chiqish. Noma'lum shaxslar uchun `employee_id` bo'sh va `is_known = false` |

### Muhim maydonlar

| Maydon | Ma'nosi |
|---|---|
| `direction` | `IN` yoki `OUT` |
| `status` | `on_time`, `late`, `early_leave` |
| `confidence` | Moslik darajasi (0 dan 1 gacha) |
| `snapshot_path` | Kesib olingan yuz rasmi |
| `frame_path` | Yuz belgilangan to'liq kadr |
| `bbox` | Kadrdagi yuz joylashuvi |
| `face_update_required` | Xodimning yuz rasmini yangilash kerakligi belgisi |

Rasmlar `backend/static/snapshots` va `backend/static/photos` papkalarida saqlanadi, baza esa faqat ularning yo'lini biladi.

### Bazani ko'rish

```bash
cd backend
sqlite3 -header -column davaktiv.db "SELECT id, full_name, position FROM employees;"
sqlite3 -header -column davaktiv.db "SELECT id, employee_id, direction, status, timestamp FROM attendance_logs ORDER BY id DESC LIMIT 5;"
```

---

## 10. Backend API

Interaktiv hujjat (Swagger) backend ishlab turganda: **http://localhost:8000/docs**

### Autentifikatsiya (`/api/auth`)

| Usul | Manzil | Vazifasi |
|---|---|---|
| POST | `/api/auth/login` | Email va parol bilan kirish, JWT qaytaradi |
| POST | `/api/auth/setup-super-admin` | Birinchi super administratorni yaratish |
| POST | `/api/auth/create-admin` | Yangi administrator qo'shish |

### Xodimlar (`/api/employees`)

| Usul | Manzil | Vazifasi |
|---|---|---|
| GET | `/api/employees` | Xodimlar ro'yxati |
| POST | `/api/employees` | Yangi xodim qo'shish |
| GET | `/api/employees/{id}` | Bitta xodim |
| PUT | `/api/employees/{id}` | Ma'lumotni o'zgartirish |
| DELETE | `/api/employees/{id}` | Xodimni o'chirish |
| POST | `/api/employees/{id}/photo` | Yuz rasmini yuklash, yuz izini saqlash |

### Davomat (`/api/attendance`)

| Usul | Manzil | Vazifasi |
|---|---|---|
| GET | `/api/attendance` | Yozuvlar ro'yxati |
| GET | `/api/attendance/today` | Bugungi holat: har bir xodim uchun birinchi kirish va oxirgi chiqish |
| GET | `/api/attendance/late` | Kechikkanlar |
| GET | `/api/attendance/report` | Davr bo'yicha hisobot |
| DELETE | `/api/attendance/clear` | Jurnalni tozalash |

### Kameralar (`/api/camera`)

| Usul | Manzil | Vazifasi |
|---|---|---|
| GET | `/api/camera/list` | Kameralar ro'yxati |
| POST | `/api/camera/start` | Kameralarni ishga tushirish |
| POST | `/api/camera/stop` | To'xtatish |
| GET | `/api/camera/status` | Holati |
| GET | `/api/camera/snapshot/{cam_id}` | Joriy kadr |
| WS | `/api/camera/stream/cam_in` | Kirish kamerasi jonli oqimi |
| WS | `/api/camera/stream/cam_out` | Chiqish kamerasi jonli oqimi |

### Agent va jonli xabarlar

| Usul | Manzil | Vazifasi |
|---|---|---|
| POST | `/api/agent/chat` | AI agentga savol, javob `{"reply": "..."}` ko'rinishida |
| WS | `/ws/notifications` | Yangi davomat hodisalari jonli oqimi |

### Misol

```bash
curl -s -X POST http://localhost:8000/api/agent/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Bugun nechta xodim keldi?"}'
```

### Jonli xabar formati

Davomat yozilganda panelga shunday ma'lumot yuboriladi:

```json
{
  "status": "late",
  "confidence": 0.81,
  "camera_id": "cam_in",
  "bbox": [120, 80, 260, 240],
  "frame_url": "/static/snapshots/...",
  "snapshot_url": "/static/snapshots/...",
  "message": "...",
  "timestamp": "2026-11-30T09:14:05"
}
```

---

## 11. Frontend

React ilovasi, `http://localhost:3000` da ishlaydi.

### Sahifalar

| Sahifa | Mazmuni |
|---|---|
| **Kirish** | Email va parol |
| **Bosh sahifa** | Besh ko'rsatkich, kameralar paneli, noma'lum shaxslar, bugungi davomat jurnali |
| **Xodimlar** | Ro'yxat, qo'shish, tahrirlash, o'chirish, yuz rasmini yuklash |
| **Davomat** | Yozuvlar tarixi |
| **Hisobotlar** | Davr bo'yicha ma'lumot |

### Bosh sahifadagi ko'rsatkichlar

| Kartochka | Qiymati |
|---|---|
| Jami xodimlar | Faol xodimlar soni |
| Vaqtida kelgan | Bugun o'z vaqtida kirganlar |
| Kechikkan | Bugun kechikib kirganlar |
| Kelmagan | Bugun hali kelmaganlar |
| Noma'lum shaxslar | Bugun tanilmagan yuzlar soni |

Jadvalni filtr tugmalari bilan saralash mumkin: hammasi, vaqtida, kechikkan, kelmagan.

### Jonli yangilanish

Frontend `/ws/notifications` ga ulanadi (`live.js`). Yangi hodisa kelganda ro'yxat qayta yuklanadi, yon paneldagi "jonli" belgisi esa ulanish holatini ko'rsatadi.

### AI yordamchi vidjeti

Sahifaning o'ng pastki burchagida robot-yordamchi turadi. Ustiga bosilsa chat oynasi ochiladi, savol `POST /api/agent/chat` ga yuboriladi. Yangi panelda agent oynasi `frontend-new/src/components/AIAssistantDrawer.tsx` faylida (yon menyudagi "AI yordamchi").

### Tillar va mavzu

Interfeys `i18next` bilan o'zbek, rus va ingliz tillarida. Til tanlovi yuqori o'ng burchakda (UZ, RU, EN), yorug' va qorong'i mavzu esa quyosh/oy tugmasi bilan almashtiriladi.

---

## 12. Telegram bildirishnomalari

Backend Telegram Bot API orqali kanalga xabar yuboradi.

| Holat | Xabar mazmuni |
|---|---|
| Taniqli xodim | Ism, lavozim, kirdi/chiqdi, vaqt, aniqlik foizi, yuz rasmi |
| Noma'lum shaxs | "Noma'lum shaxs kirdi/chiqdi", tashkilot nomi, vaqt, aniqlik foizi, yuz rasmi |

- Rasm bo'lsa `sendPhoto`, bo'lmasa `sendMessage` ishlatiladi.
- Xabar alohida oqimda yuboriladi, shuning uchun Telegram sekin bo'lsa ham kamera ishlashi to'xtamaydi.
- Xabar tili `BOT_LANG` sozlamasi bilan tanlanadi (masalan, `uz`, `ru`, `en`).
- Telegram xatosi butun dasturni to'xtatmaydi, faqat logga yoziladi.

### Botni sozlash

1. Telegramda `@BotFather` orqali bot yarating va tokenni oling.
2. Kanal yarating, botni **administrator** sifatida qo'shing.
3. Kanal ID sini (`-100...` ko'rinishida) va tokenni `.env` ga yozing.

---

## 13. AI agent

Rahbar "bugun kim kechikdi?" deb oddiy tilda so'raydi, agent esa bazadagi haqiqiy ma'lumot bo'yicha javob beradi.

### Ishlash tartibi

1. Foydalanuvchi savol yozadi (vidjet orqali).
2. Backend bazadan bugungi holatni yig'adi: jami xodimlar, kelganlar va ularning foizi, ketganlar, kechikkanlar ro'yxati, kelmaganlar ro'yxati, so'nggi hodisalar, xodimlar ro'yxati.
3. Bu ma'lumot va savol Gemini ga yuboriladi.
4. Model faqat berilgan ma'lumotga tayanib, o'zbek tilida qisqa javob qaytaradi. Ma'lumot bo'lmasa, "Ma'lumot mavjud emas" deydi.

| Parametr | Qiymat |
|---|---|
| Model | `gemini-3.1-flash-lite` (`api/agent.py` dagi `GEMINI_MODEL`) |
| Harorat | 0.3 (aniqroq javob uchun past) |
| Javob uzunligi | 512 tokengacha |
| Qayta urinish | Server band bo'lsa (503), 3 martagacha |
| Kalit | `.env` dagi `GEMINI_API_KEY` |

### Savol misollari

- Bugun nechta xodim keldi?
- Kim kechikdi?
- Kim hali kelmadi?
- Oxirgi kirgan kim?

> Agent bazadagi `direction` qiymatlari `IN` va `OUT` bilan ishlaydi. Agar kelgan-ketganlar soni doim nol chiqsa, `api/agent.py` dagi so'rovlarda yo'nalish qiymatlarini tekshiring.

---

## 14. Loyiha tuzilmasi

```text
AI_Davaktiv/
├── backend/
│   ├── main.py                 # FastAPI ilovasi, CORS, WebSocket (/ws/notifications)
│   ├── api/
│   │   ├── auth.py             # login, administratorlar
│   │   ├── employees.py        # xodimlar CRUD, rasm yuklash
│   │   ├── attendance.py       # davomat ro'yxati, bugun, hisobot
│   │   ├── camera.py           # kamera oqimi, tanish, yozish, Telegram, WebSocket
│   │   ├── face_recognition.py # yuz topish va embedding
│   │   └── agent.py            # Gemini agent
│   ├── core/
│   │   ├── config.py           # .env sozlamalari
│   │   ├── database.py         # SQLAlchemy ulanishi
│   │   ├── dependencies.py     # autentifikatsiya bog'liqliklari
│   │   ├── security.py         # parol va JWT
│   │   └── i18n.py             # Telegram xabarlari tarjimasi
│   ├── models/
│   │   ├── employee.py         # Employee, FaceEmbedding
│   │   ├── attendance.py       # AttendanceLog
│   │   └── user.py             # User
│   ├── static/
│   │   ├── photos/             # xodimlar rasmlari
│   │   └── snapshots/          # kamera olgan yuz rasmlari
│   ├── requirements.txt        # to'liq (GPU bilan ishlash mumkin)
│   ├── requirements-server.txt # server uchun, faqat CPU
│   ├── .env.example            # sozlamalar namunasi
│   ├── run_dev.sh              # ishlab chiqish uchun ishga tushirish
│   ├── start.sh / stop.sh      # ishga tushirish va to'xtatish skriptlari
│   └── davaktiv.db             # SQLite bazasi (gitga kirmaydi)
├── frontend-new/               # panel (Vite + React + TypeScript + Tailwind), 3000-portda
│   ├── package.json
│   └── src/
│       ├── pages/              # Bosh panel, Xodimlar, Davomat, Hisobotlar, Kameralar, Sozlamalar
│       ├── components/         # Sidebar, AIAssistantDrawer, CameraFeed va boshqalar
│       ├── services/api.ts     # backend bilan aloqa
│       └── config.ts           # API_URL va WS_URL (avtomatik aniqlanadi)
├── ai_models/                  # YuNet yuz detektori (.onnx)
├── docs/
│   ├── architecture.svg
│   ├── attendance-flow.svg
│   ├── screenshots/            # README dagi rasmlar
│   └── lab/                    # o'quv laboratoriyalari hujjatlari
└── README.md
```

InsightFace modellari (`buffalo_l`) birinchi ishga tushishda avtomatik yuklanadi va foydalanuvchi papkasidagi `~/.insightface` ga saqlanadi.

---

## 15. O'rnatish va ishga tushirish

### Talablar

| Nima | Versiya |
|---|---|
| Python | 3.12 |
| Node.js | 18 va undan yuqori |
| Git | istalgan yangi versiya |
| Kamera | RTSP qo'llaydigan IP-kamera yoki sinash uchun oddiy veb-kamera |

### 1. Loyihani olish

```bash
git clone https://github.com/Sayfulloh0417/<repository-nomi>.git
cd <repository-nomi>
```

### 2. Backend

```bash
cd backend
python3.12 -m venv venv
source venv/bin/activate
pip install -r requirements.txt        # serverda GPU bo'lmasa: requirements-server.txt

cp .env.example .env                   # so'ng .env ni to'ldiring (16-bo'limga qarang)
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Tekshirish: brauzerda `http://localhost:8000/docs` ochilishi kerak.

### 3. Birinchi administrator

Baza yangi bo'lsa, `users` jadvali bo'sh bo'ladi va login 401 qaytaradi. Birinchi super administratorni `http://localhost:8000/docs` sahifasidagi `POST /api/auth/setup-super-admin` orqali yarating (kerakli maydonlar shu yerda ko'rinadi). Sozlamalar `.env` dagi `SUPER_ADMIN_EMAIL` va `SUPER_ADMIN_PASSWORD` bilan bog'liq.

### 4. Frontend

```bash
cd frontend
npm install
npm start
```

Panel `http://localhost:3000` da ochiladi. Backend boshqa manzilda bo'lsa, `REACT_APP_API_URL` ni belgilang.

### 5. Birinchi ishga tushirish tartibi

1. Panelga kiring.
2. **Xodimlar** sahifasida xodim qo'shing va aniq, old tomondan olingan yuz rasmini yuklang.
3. Bosh sahifada kameralarni ulang (tugma "Kameralarni ochish").
4. Kamera oldidan o'ting. Jurnalda yangi yozuv va Telegramda xabar paydo bo'ladi.

---

## 16. Sozlamalar (.env)

Fayl `backend/.env`. **Gitga qo'shilmaydi.** Namuna `.env.example` da.

```env
# Baza va xavfsizlik
DATABASE_URL=sqlite:///./davaktiv.db
SECRET_KEY=uzun_tasodifiy_kalit_yozing
SUPER_ADMIN_EMAIL=admin@example.uz
SUPER_ADMIN_PASSWORD=kuchli_parol_yozing
DEBUG=false

# Telegram
TELEGRAM_BOT_TOKEN=123456:ABC...
TELEGRAM_CHANNEL_ID=-100xxxxxxxxxx
BOT_LANG=uz

# Kameralar
CAMERA_IN_RTSP=rtsp://login:parol@192.168.1.10:554/Streaming/Channels/101
CAMERA_OUT_RTSP=rtsp://login:parol@192.168.1.11:554/Streaming/Channels/101
CAMERA_IN_SOURCE=
WEBCAM_INDEX=0

# Tanish
MATCH_THRESHOLD=0.45
COOLDOWN_SEC=30

# Tarmoq
API_BASE_URL=http://localhost:8000
CORS_ORIGINS=http://localhost:3000

# AI agent
GEMINI_API_KEY=sizning_kalitingiz
```

| O'zgaruvchi | Ma'nosi |
|---|---|
| `DATABASE_URL` | Baza manzili (SQLite fayli) |
| `SECRET_KEY` | JWT imzolash kaliti. Uzun va tasodifiy bo'lsin |
| `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` | Birinchi administrator |
| `DEBUG` | Ishlab chiqish rejimi |
| `TELEGRAM_BOT_TOKEN` | Bot tokeni |
| `TELEGRAM_CHANNEL_ID` | Kanal ID si |
| `BOT_LANG` | Telegram xabari tili (masalan, `uz`) |
| `CAMERA_IN_RTSP`, `CAMERA_OUT_RTSP` | Kirish va chiqish kameralari manzili |
| `CAMERA_IN_SOURCE`, `WEBCAM_INDEX` | Kirish kamerasi manbasini almashtirish va veb-kamera raqami (sinash uchun) |
| `EZVIZ_RTSP_URL` | Eski kamera manzili, orqaga moslik uchun qoldirilgan |
| `MATCH_THRESHOLD` | Yuz moslik chegarasi |
| `COOLDOWN_SEC` | Bir xodim uchun takroriy yozuv orasidagi vaqt (soniya) |
| `API_BASE_URL` | Backendning tashqi manzili |
| `CORS_ORIGINS` | Frontend manzillari ro'yxati |
| `GEMINI_API_KEY` | Gemini API kaliti |

> Mahalliy tarmoqdagi manzillardan ulanish uchun CORS qoidasi `localhost`, `127.0.0.1`, `10.x.x.x`, `192.168.x.x` va `100.x.x.x` (Tailscale) manzillariga ruxsat beradi.

---

## 17. Kameralarni ulash

### Talab

| Parametr | Tavsiya |
|---|---|
| Protokol | RTSP |
| Video | H.264 |
| Tarmoq | Kamera va server bir tarmoqda (masalan, `192.168.30.x`) |
| Joylashuv | Yuz kadrda aniq va yorug' ko'rinadigan, bevosita old tomondan |

### RTSP manzili

Hikvision kameralari uchun odatiy shakl:

```text
rtsp://LOGIN:PAROL@KAMERA_IP:554/Streaming/Channels/101
```

Manzilni tekshirish (kompyuterda VLC bo'lsa, "Open Network Stream"), yoki terminalda:

```bash
ffplay "rtsp://LOGIN:PAROL@KAMERA_IP:554/Streaming/Channels/101"
```

Ochilmasa, backendda ham ochilmaydi.

### Sinash uchun veb-kamera

Kameralar hali yo'q bo'lsa, kirish kamerasi manbasini veb-kameraga almashtirish mumkin (`CAMERA_IN_SOURCE`, `WEBCAM_INDEX`).

### Yaxshi natija uchun

- Kamerani ko'z balandligiga, yuzga to'g'ri qaratib qo'ying.
- Orqadan kuchli yorug'lik (deraza, lampa) tushmasin.
- Xodimning rasmi ham aniq, yaxshi yoritilgan va old tomondan olingan bo'lsin.
- Kameralar server bilan kabel orqali ulangani ma'qul, Wi-Fi videoni sekinlashtirishi mumkin.

---

## 18. Serverga joylashtirish

Loyiha alohida kompyuterda (server) doimiy ishlashi uchun mo'ljallangan.

```mermaid
flowchart LR
    subgraph Ofis["Ofis tarmog'i"]
        C1["Kirish kamerasi"]
        C2["Chiqish kamerasi"]
        S["Server (Ubuntu)<br/>backend + frontend + baza"]
    end
    C1 -->|"RTSP"| S
    C2 -->|"RTSP"| S
    S -->|"Bot API"| TG["Telegram"]
    S -->|"API"| GM["Gemini"]
    A["Administrator<br/>(ofis ichida)"] -->|"192.168.x.x:3000"| S
    R["Administrator<br/>(masofadan)"] -->|"Tailscale / SSH"| S
```

### Asosiy qadamlar

| Qadam | Tafsilot |
|---|---|
| Operatsion tizim | Ubuntu |
| Python | 3.12 (masalan, `uv` orqali) |
| Kutubxonalar | GPU bo'lmasa `requirements-server.txt` (faqat CPU) |
| Tarmoq | Server kabel orqali kameralar bilan bir tarmoqda |
| Masofadan kirish | Tailscale va SSH. Router sozlamalarini o'zgartirish shart emas |
| Doimiy ishlash | `systemd` xizmati sifatida (backend va frontend uchun) |
| Yangilash | Yangi kod `git pull` bilan olinadi, xizmat qayta ishga tushiriladi |

### Eslatmalar

- Serverda ham `.env` faylini qo'lda yarating, u gitda yo'q.
- Faqat ofis ichida ishlatiladigan bo'lsa, tashqi domen shart emas. Tashqaridan kirish kerak bo'lsa, Tailscale eng oddiy va xavfsiz yo'l.
- GPU bo'lsa, `onnxruntime-gpu` o'rnatilsa, tanish tezroq ishlaydi.

---

## 19. Xavfsizlik va shaxsiy ma'lumotlar

### Tizim xavfsizligi

| Chora | Holati |
|---|---|
| Parollar xeshlangan holda saqlanadi | Ha |
| Panelga kirish JWT bilan | Ha |
| Rollar (SUPER_ADMIN, admin) | Ha |
| CORS cheklangan manzillar bilan | Ha |
| `.env`, bazani gitga qo'shmaslik | `.gitignore` orqali (tavsiya) |
| Telegram tokeni va API kalitlari kodda emas | Ha, faqat `.env` da |

### Qoidalar

- `.env` faylini hech kimga yubormang va hisobotga skrinshot qilib qo'ymang.
- Token chatga yoki gitga tushib qolsa, uni **darhol** yangilang (`@BotFather` → `/revoke`).
- `SECRET_KEY` va administrator parolini murakkab qiling.
- Zaxira nusxa: `davaktiv.db` va `backend/static` ni vaqti-vaqti bilan nusxalang.

### Shaxsiy ma'lumotlar

Yuz rasmi va yuz izi **biometrik ma'lumot**, ya'ni shaxsiy ma'lumotning nozik turi.

- Xodimlarni tizim haqida oldindan xabardor qiling va ularning roziligini oling.
- Ma'lumotga faqat vakolatli administratorlar kirsin.
- Xodim ishdan ketsa, uning yuz ma'lumotlarini o'chiring (xodimni o'chirganda yuz izlari ham o'chadi).
- Saqlash muddatini tashkilot siyosatiga muvofiq belgilang.
- Mahalliy qonunchilik talablariga rioya qiling.

---

## 20. Tez-tez uchraydigan muammolar

| Alomat | Ehtimoliy sabab | Yechim |
|---|---|---|
| Login: 401 (login yoki parol xato) | Baza yangi, `users` jadvali bo'sh. Yoki brauzer eski emailni avtomatik to'ldirgan | `setup-super-admin` ni chaqiring, emailni qo'lda yozing |
| Frontend bo'sh oq/qora ekran | Eski dev-server ishlab turibdi yoki fayl bo'sh | Eski jarayonni to'xtating, `npm start` ni qayta ishga tushiring, konsolni tekshiring |
| Brauzer konsolida CORS xatosi | Frontend manzili ruxsat ro'yxatida yo'q | `CORS_ORIGINS` ga manzilni qo'shing, backendni qayta ishga tushiring |
| Kamera "Ulanmagan" | RTSP manzil noto'g'ri, kamera boshqa tarmoqda yoki port yopiq | Manzilni VLC/ffplay da tekshiring, tarmoqni ko'ring |
| Yuz tanilmayapti | Xodim rasmi sifatsiz, yoritish yomon, chegara juda yuqori | Aniq rasm yuklang, yoritishni yaxshilang, `MATCH_THRESHOLD` ni biroz pasaytiring |
| Boshqa odam xodim deb tanilyapti | Chegara juda past | `MATCH_THRESHOLD` ni oshiring, xodimning bir nechta sifatli rasmini qo'shing |
| Telegramga xabar kelmayapti | Token yoki kanal ID xato, bot kanalda administrator emas | Qiymatlarni tekshiring, botni kanalga administrator qiling |
| Agent javob bermayapti yoki "hech kim kelmadi" deyapti | `GEMINI_API_KEY` yo'q yoki eskirgan, model nomi eskirgan, so'rovdagi `direction` qiymati bazadagi `IN`/`OUT` ga mos emas | Kalitni tekshiring, `GEMINI_MODEL` ni mavjud modelga almashtiring, so'rovlarda `IN`/`OUT` ishlating |
| Agent juda sekin javob beradi | Tashqi API kechikishi | Tezroq (lite) modeldan foydalaning, ulanishni tekshiring |
| Panel yangilanmayapti (jonli belgi o'chiq) | WebSocket ulanmagan | Backend ishlayotganini va `WS_URL` ni tekshiring |
| Jurnalda bir odam ketma-ket ko'p marta | Kamera odamni bir necha marta ko'ryapti | `COOLDOWN_SEC` ni oshiring |

---

## 21. Git va ishlab chiqish tartibi

### Branchlar

| Branch | Vazifasi |
|---|---|
| `main` | Barqaror, tayyor versiya |
| `develop` | Ishlab chiqish: yangi imkoniyatlar shu yerda yig'iladi |
| `feature/*` | Har bir yangi imkoniyat uchun alohida branch |

```text
feature/... ──► develop ──► main
```

### Ish tartibi

```bash
git checkout develop
git checkout -b feature/yangi-imkoniyat
# ... o'zgarishlar ...
git add <fayllar>
git commit -m "feat: yangi imkoniyat tavsifi"
git push -u origin feature/yangi-imkoniyat
# keyin develop ga, tayyor bo'lgach main ga birlashtiriladi
```

### Commit nomlari

| Old qo'shimcha | Ma'nosi |
|---|---|
| `feat:` | Yangi imkoniyat |
| `fix:` | Xatoni tuzatish |
| `docs:` | Hujjat |
| `refactor:` | Kodni qayta tashkil qilish |
| `chore:` | Yordamchi ishlar (sozlama, zaxira) |

### Gitga kirmaydiganlar

`.env`, `venv/`, `node_modules/`, `*.db`, `__pycache__/`, `*.bak`, `backups/`.

---

## 22. Hozirgi cheklovlar va rejalar

### Hozirgi cheklovlar

| Cheklov | Izoh |
|---|---|
| Takroriy "keldi" yozuvlari | Kirish kamerasi odamni bir necha marta ko'rsa, ketma-ket "keldi" yozuvlari paydo bo'lishi mumkin. Cooldown buni kamaytiradi, lekin to'liq yo'qotmaydi |
| Soxta rasmdan himoya yo'q | Telefon ekranidagi yoki qog'ozdagi rasm bilan aldab bo'lishi mumkin (liveness tekshiruvi yo'q) |
| Noma'lum shaxs bir kadrda aniqlanadi | Bir necha kadr bo'yicha tasdiqlash hali yo'q |
| SQLite | Bitta server va kichik-o'rta tashkilot uchun yetarli, ko'p foydalanuvchi uchun cheklangan |
| Hisobotni yuklab olish | Hozircha ekranda ko'rsatiladi, Excel/PDF eksporti yo'q |

### Reja

| Reja | Maqsad |
|---|---|
| Bir necha kadr bo'yicha tasdiqlash | Noma'lum shaxsni aniqroq aniqlash, yolg'on signallarni kamaytirish |
| Liveness (jonli yuz) tekshiruvi | Rasm bilan aldashdan himoya |
| Hisobotni Excel va PDF ga eksport qilish | Rahbarlarga tayyor hujjat |
| PostgreSQL ga o'tish | Katta tashkilot va ko'p foydalanuvchi uchun |
| Docker | O'rnatishni bir buyruqqa keltirish |
| Serverda `systemd` bilan avtomatik ishga tushish | Kompyuter o'chib yonsa ham tizim o'zi turadi |
| Mobil ko'rinish yaxshilash | Rahbar telefondan qulay ko'rishi uchun |
| Ko'p filial | Bir necha joydagi kameralarni bitta panelda ko'rish |
| Telegram bot buyruqlari | Botdan to'g'ridan-to'g'ri "bugun kim kelmadi" so'rash |

### Kodni yaxshilash g'oyalari

Hozir Telegram, WebSocket va bazaga yozish `camera.py` ichida birga turibdi. Kelajakda xabar yuborish usullarini umumiy interfeys (port) orqali ajratish, bog'liqliklarni tashqaridan berish (Dependency Injection) va kamera, tanish, davomat mantig'ini alohida modullarga bo'lish kodni testlash va kengaytirishni osonlashtiradi.

---

## 23. Muallif

**Qalandarov Sayfulloh**
Sharof Rashidov nomidagi Samarqand davlat universiteti, Dasturiy injiniring yo'nalishi.
GitHub: [Sayfulloh0417](https://github.com/Sayfulloh0417)

Loyiha **DavAktiv** tashkiloti uchun ishlab chiqilgan va o'quv jarayonida (dasturiy tizimlarni loyihalash fani laboratoriya ishlari) qo'llanilgan.
