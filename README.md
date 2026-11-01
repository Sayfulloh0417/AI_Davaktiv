# DavAktiv_AI — Yuz Tanish Asosida Davomat Tizimi

Davlat aktivlarini boshqarish tashkiloti (DavAktiv) xodimlari uchun yuz tanish texnologiyasiga asoslangan avtomatik davomat tizimi.

## Texnologiyalar

- **Backend:** FastAPI (Python)
- **Yuz tanish:** InsightFace ArcFace + YuNet
- **Ma'lumotlar bazasi:** SQLite (davaktiv.db)
- **Frontend:** React.js + Tailwind CSS
- **AI Agent:** Gemini API
- **Bildirishnoma:** Telegram Bot

## Loyiha tuzilmasi
AI_Davaktiv/
├── backend/ # FastAPI server
│ ├── api/ # Endpointlar
│ ├── core/ # Konfiguratsiya
│ ├── models/ # DB modellari
│ └── main.py
├── frontend/ # React.js UI
│ └── src/
└── AI_Davaktiv/ # AI modellari

## Branch strategiyasi

- `main` — ishlab chiqarish (production)
- `develop` — ishlab chiqish (development)
- `feature/*` — yangi funksiyalar

## Ishga tushirish

```bash
cd backend
bash run_dev.sh
```

## Kamera sozlamalari

- Kirish kamerasi: `CAMERA_IN_RTSP` (.env da)
- Chiqish kamerasi: `CAMERA_OUT_RTSP` (.env da)

## Muallif

Qalandarov Sayfulloh — SamDU, Dasturiy injiniring
