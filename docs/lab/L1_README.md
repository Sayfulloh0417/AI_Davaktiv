# L1. Versiyalarni boshqarish — DavAktiv_AI

## Branch strategiyasi
- `main` — ishlab chiqarish (serverda ishlaydigan versiya)
- `develop` — ishlab chiqish va sinov
- `feature/*` — yangi funksiyalar

## Ish tartibi
1. `develop` dan yangi `feature/*` branch ochiladi
2. O'zgarishlar commit qilinadi
3. Branch `develop` ga merge qilinadi
4. Sinovdan o'tgach `develop` → `main`
