# GeoTour (`geotour-data-exchange-core`)

Монорепозиторій платформи керованого обміну туристичними даними та маршрутами **GeoTour Data Exchange**, побудованої за принципами **Data Governance by Design** та **Privacy by Design** (геопошук за радіусом **5 / 10 / 25 км**, Consent Management, Dual Coordinates, RBAC, GDPR-видалення даних та Audit Log).

---

## 📌 Загальна інформація

- **Назва проєкту:** GeoTour Data Exchange Platform
- **Дисципліна:** Проєктування інформаційних систем (ПІС)
- **Кафедра:** Автоматизованих систем управління (АСУ)
- **Заклад вищої освіти:** Національний університет «Львівська політехніка»

### 👥 Команда розробників
- **Кукуляк Дмитро** — PM, QA Lead
- **Давидюк Віталій** — Tech Lead, System Architect, Backend Developer
- **Височанський Арсен** — Business Analyst, Data Governance Lead, UX Researcher
- **Чіка Неля** — UI/UX Designer

---

## 🛠 Технологічний стек

| Компонент | Технології |
| :--- | :--- |
| **Backend (`backend/`)** | Python 3.12+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0 (async), PyJWT |
| **Database** | PostgreSQL 16 + PostGIS 3.4 (Docker) / SQLite + aiosqlite (локально) |
| **Mobile (`mobile/`)** | React Native, Expo, TypeScript, React Navigation (Bottom Tabs + Stack), `expo-location`, `react-native-maps` |
| **Інфраструктура** | Docker & Docker Compose |

---

## 📁 Структура монорепозиторію

```text
geotour-data-exchange-core/
├── backend/                     # FastAPI бекенд-сервіс
│   ├── src/
│   │   ├── main.py              # Точка входу FastAPI додатку + lifespan init_db
│   │   ├── api/                 # Роутери API:
│   │   │   ├── health.py        # GET /health
│   │   │   ├── privacy.py       # GET /privacy-policy (HTML) та /api/v1/privacy-policy (JSON)
│   │   │   ├── auth.py          # Реєстрація, вхід (JWT), профіль, згоди, GDPR-видалення
│   │   │   ├── exchange.py      # Пошук турів, створення турів, бронювання, consent, audit-logs
│   │   │   └── tours.py         # Базові гео-ендпоінти Haversine (/api/v1/geo/*)
│   │   ├── models/              # Pydantic-схеми та SQLAlchemy ORM моделі
│   │   ├── services/            # Haversine георозрахунки, PBKDF2 + JWT, IP-анонімізація
│   │   └── db/                  # Підключення до БД, schema.sql (PostGIS) та seed.py (7 турів)
│   ├── tests/                   # 19 автоматичних тестів (TC-01..TC-06, auth, RBAC, geo, health)
│   ├── Dockerfile               # Docker-образ бекенду
│   ├── .dockerignore            # Виключення для Docker-збірки
│   ├── requirements.txt         # Залежності Python
│   └── .env.example             # Приклад змінних оточення
├── mobile/                      # Мобільний додаток (Expo + React Native)
│   ├── src/
│   │   ├── components/          # UI-компоненти (BackButton)
│   │   ├── constants/           # Тема, радіуси пошуку, текст Privacy Policy v1.0
│   │   ├── context/             # AuthContext (JWT + AsyncStorage), LocationContext (GPS + Fallback)
│   │   ├── navigation/          # 4-вкладкова нижня навігація (Каталог, Мапа, Мої тури, Акаунт)
│   │   ├── screens/             # Усі екрани додатку (без мокапів, підключені до API)
│   │   └── services/            # Типізований REST API клієнт
│   ├── assets/                  # Іконки та splash-ресурси
│   ├── App.tsx                  # Кореневий компонент додатку
│   ├── app.json                 # Конфігурація Expo
│   ├── .env.example             # Приклад EXPO_PUBLIC_API_URL
│   ├── package.json             # Залежності та скрипти npm
│   └── tsconfig.json            # Конфігурація TypeScript (strict)
├── docs/                        # Проєктна документація та схеми БД
│   ├── ER_DIAGRAM.md            # Опис ER-схеми (Data Governance, Dual Coordinates)
│   └── dbml_schema.dbml         # Схема для імпорту в dbdiagram.io
├── docker-compose.yml           # Локальне розгортання backend + PostGIS
├── .gitignore                   # Спільні правила ігнорування Git
├── LICENSE                      # Ліцензія MIT
└── README.md                    # Документація монорепозиторію
```

---

## 🚀 Швидкий запуск

### 1. Backend + PostgreSQL/PostGIS (Docker Compose)

```bash
docker compose up --build
```

- **API:** http://localhost:8000
- **Swagger UI:** http://localhost:8000/docs
- **Політика конфіденційності (HTML):** http://localhost:8000/privacy-policy
- **Health Check:** http://localhost:8000/health

### 2. Backend локально (без Docker — автоматичний SQLite + Seed Data)

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux / macOS:
source .venv/bin/activate

pip install -r requirements.txt
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

При старті база даних автоматично заповнюється **4 тестовими акаунтами** та **7 еталонними турами Львова й області** (`tour_101`–`tour_107`).

### 3. Mobile (Expo + React Native)

```bash
cd mobile
npm install
# Скопіюйте .env.example -> .env.local та вкажіть LAN IP вашого ПК для тесту на телефоні
npm start
```

Додаткові команди:
```bash
npm run android   # Запуск на Android
npm run ios       # Запуск на iOS (macOS)
npx tsc --noEmit  # Перевірка типів TypeScript
```

---

## 👤 Тестові акаунти (Seed Data)

Пароль для всіх демонстраційних акаунтів: **`password123`**

| Роль | Email | Призначення |
| :--- | :--- | :--- |
| `tourist` | `olena.tourist@example.com` | Пошук турів, бронювання, розкриття точної адреси (токен згоди: `cns_geo_98a7f6e5d4c3b2a1`) |
| `guide` | `ivan.guide@example.com` | Публікація нових турів із подвійними координатами (`POST /api/v1/tours`) |
| `guide` | `maria.tours@example.com` | Гід маршрутів у Львові та Жовкві |
| `governance_admin` | `admin.governance@geotour.local` | Перегляд журналу аудиту (`GET /api/v1/admin/audit-logs`) |

---

## 🌍 Основні ендпоінти Backend API

### Авторизація та GDPR-приватність
- `POST /api/v1/auth/register` — реєстрація (**обов'язкова згода `privacy_policy_accepted: true`**)
- `POST /api/v1/auth/login` — вхід із видачею JWT Bearer токена
- `GET /api/v1/auth/me` / `PATCH /api/v1/auth/me` — перегляд та оновлення профілю / ролі
- `POST /api/v1/auth/me/consent` — керування згодами (`GEOLOCATION`, `DATA_PROCESSING`)
- `DELETE /api/v1/auth/me/data` — видалення всіх персональних даних і історії активності
- `DELETE /api/v1/auth/me` — повне видалення акаунту та всіх пов'язаних даних
- `GET /privacy-policy` та `GET /api/v1/privacy-policy` — Політика конфіденційності (v1.0)

### Обмін туристичними даними (Data Exchange & Governance)
- `POST /api/v1/tours/search` — пошук за Haversine (радіус **5 / 10 / 25 км**) із Data Governance Guard (`403 CONSENT_REQUIRED` без згоди) та Fallback за містом
- `GET /api/v1/tours/{tour_id}` — публічна картка туру (без точної адреси й телефону гіда)
- `POST /api/v1/tours` — публікація нового туру (RBAC: лише `guide`)
- `POST /api/v1/bookings` — бронювання туру
- `GET /api/v1/bookings/me` — історія замовлень і створені маршрути користувача
- `GET /api/v1/bookings/{booking_id}/details` — розкриття закритої точки збору й телефону гіда (RBAC: лише власник броні)
- `POST /api/v1/consent/grant` / `POST /api/v1/consent/revoke` — видача та відкликання `consent_token`
- `GET /api/v1/admin/audit-logs` — журнал аудиту безпеки (RBAC: лише `governance_admin`)

---

## 🧪 Тестування (19 тестів включно з TC-01 — TC-06)

```bash
cd backend
pytest -v
```

Покриває контрольну матрицю QA (**TC-01..TC-06**): геопошук 5/10/25 км, Fallback без GPS, блокування `403 CONSENT_REQUIRED` + запис `BLOCKED` в `audit_logs`, приховування точної адреси до бронювання, розкриття деталей лише власнику броні, валідацію координат `422`, авторизацію, RBAC та GDPR-видалення.

---

## 📚 Документація

- [ER-діаграма та специфікація БД](docs/ER_DIAGRAM.md)
- [DBML-схема для dbdiagram.io](docs/dbml_schema.dbml)

---

## 📄 Ліцензія

Проєкт розповсюджується під ліцензією [MIT](LICENSE).
