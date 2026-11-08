# L2. DavAktiv_AI loyiha tuzilmasi

## Qatlamlar
| Qatlam | Katalog | Vazifasi |
|---|---|---|
| Controller | `backend/api/` | HTTP so'rovlarni qabul qilish, javob qaytarish |
| Service | `backend/services/` | Biznes qoidalar (kechikish, erta ketish, davomat foizi) |
| Repository | `backend/repositories/` | Ma'lumotlar bazasi bilan ishlash |
| Model | `backend/models/` | Jadvallar (Employee, AttendanceLog, User) |
| Config | `backend/core/`, `.env.example` | Sozlamalar (koddan ajratilgan) |
| Test | `backend/tests/` | Avtomatik testlar (pytest) |

## So'rov qanday o'tadi
Controller (api) -> Service -> Repository -> Model -> SQLite

## Testlarni ishga tushirish
    cd backend
    python -m pytest -v
