# Yangi DavAktiv paneli (frontend-new)

Server 3000-portda (davaktiv-frontend xizmati, `frontend/build`) endi yangi panelni ko'rsatadi.

## Qanday deploy bo'ladi
- `main` ga push → GitHub Actions (serverdagi runner) → `deploy/server-update.sh`.
- `frontend-new/` o'zgarsa (yoki hozir eski panel turgan bo'lsa) yangi panel quriladi:
  `npm install` + `vite build --outDir dist-new`, so'ng `frontend/build` ga qo'yiladi.
- Build xato bo'lsa eski build qoladi, Telegramga ogohlantirish keladi.
- Vite 8 uchun Node 20.19+ kerak. Workflow Node 22 ni o'zi o'rnatadi (`actions/setup-node`).
- Birinchi almashtirishda eski FaceGuard build `frontend/build-faceguard` ga saqlanadi.

## Eski panelga qaytish
`backend/.env` ga `PANEL=old` yozing va main'ga istalgan push qiling (yoki Actions'da
deploy'ni qo'lda ishga tushiring, agar yangi commit bo'lsa). Qaytish uchun qatorni o'chiring.

## Sozlash
Odatda hech narsa kerak emas: backend manzili avtomatik aniqlanadi
(localhost / IP → `:8000`, domen → shu domen). Boshqa manzil kerak bo'lsa
`frontend-new/.env` ga `VITE_API_URL=...` yozing. Backendsiz ko'rish: `VITE_APP_MODE=demo`.

## Backend o'zgarishlari
- Xodimga `department` (bo'lim) maydoni qo'shildi; eski bazaga ustun ishga tushganda
  avtomatik qo'shiladi (`main.py: _add_missing_columns`). Agent ham bo'limni biladi.
- `PUT /api/employees/{id}` endi yuborilmagan maydonlarni o'zgartirmaydi.

## Agent oynasi (yangi panelda)
Saqlanadigan suhbatlar va yon panel (ochish, nomini o'zgartirish, o'chirish), to'xtatish
tugmasi, xodim qo'shishda yuz rasmi majburiy, o'chirish/o'zgartirish tasdiq bilan,
Excel/CSV hisobotni yuklab olish, ochilish animatsiyasi.
