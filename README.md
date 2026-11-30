# GeoTour (`geotour-data-exchange-core`)

Монорепозиторій платформи **GeoTour** — екосистеми для пошуку екскурсій з гідом і спільних поїздок із захистом приватності геолокації (Data Governance, Consent Management, Dual Coordinates, Audit Log).

---

## 📌 Загальна інформація

- **Назва проєкту:** GeoTour Data Exchange Core
- **Дисципліна:** Проєктування інформаційних систем (ПІС)
- **Кафедра:** Автоматизованих систем управління (АСУ)
- **Заклад вищої освіти:** Національний університет «Львівська політехніка»

### 👥 Команда розробників
- **Давидюк Віталій**
- **Кукуляк Дмитро**
- **Чіка Неля**
- **Височанський Арсен**

---

## 🛠 Технологічний стек

| Компонент | Технології |
| :--- | :--- |
| **Backend (`backend/`)** | Python 3.12+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.0 (async) |
| **Database** | PostgreSQL 16 + PostGIS 3.4 |
| **Mobile (`mobile/`)** | React Native, Expo, TypeScript, React Navigation |
| **Інфраструктура** | Docker & Docker Compose |

---

## 📁 Структура монорепозиторію

```text
geotour-data-exchange-core/
├── backend/                     # FastAPI бекенд-сервіс
│   ├── src/
│   │   ├── main.py              # Точка входу FastAPI додатку
│   │   ├── api/                 # Роутери API (/health, /api/v1/geo/*)
│   │   ├── models/              # Pydantic-схеми та SQLAlchemy ORM моделі
│   │   ├── services/            # Бізнес-логіка та георозрахунки (Haversine)
│   │   ├── governance/          # Модуль RBAC, Consent Management та Audit Log
│   │   └── db/                  # Підключення до БД та DDL-схема (schema.sql)
│   ├── tests/                   # Юніт- та інтеграційні тести бекенду
│   ├── Dockerfile               # Docker-образ бекенду
│   ├── .dockerignore            # Виключення для Docker-збірки
│   ├── requirements.txt         # Залежності Python
│   └── .env.example             # Приклад змінних оточення
├── mobile/                      # Мобільний додаток (Expo + React Native)
│   ├── src/
│   │   ├── constants/           # Кольори, тема, радіуси пошуку
│   │   ├── navigation/          # Навігація (RootNavigator)
│   │   └── screens/             # Екрани додатку (01–12)
│   ├── assets/                  # Іконки та splash-ресурси
│   ├── App.tsx                  # Кореневий компонент додатку
│   ├── app.json                 # Конфігурація Expo
│   ├── package.json             # Залежності та скрипти npm
│   └── tsconfig.json            # Конфігурація TypeScript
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

### 1. Backend + PostgreSQL/PostGIS (Docker Compose — рекомендовано)

Із кореня репозиторію:

```bash
docker compose up --build
```

- **API:** [http://localhost:8000](http://localhost:8000)
- **Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **Health Check:** [http://localhost:8000/health](http://localhost:8000/health)

Схема бази даних (`backend/src/db/schema.sql`) застосовується автоматично при першому старті контейнера `db`.

Зупинка контейнерів:
```bash
docker compose down
```

### 2. Backend локально (без Docker)

```bash
cd backend

# Створення та активація віртуального середовища
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux / macOS:
source .venv/bin/activate

# Встановлення залежностей
pip install -r requirements.txt

# Запуск сервера розробки
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Mobile (Expo + React Native)

```bash
cd mobile

# Встановлення залежностей
npm install

# Запуск Expo dev-сервера
npm start
```

Додаткові команди:
```bash
npm run android   # Запуск на Android-емуляторі / пристрої
npm run ios       # Запуск на iOS-симуляторі (macOS)
npm run web       # Запуск у браузері
npx tsc --noEmit  # Перевірка типів TypeScript
```

---

## 🌍 Основні ендпоінти Backend API

### Health Check
- `GET /health` — перевірка стану сервісу:
  ```json
  {
    "status": "ok",
    "service": "GeoTour Data Exchange",
    "version": "0.1.0"
  }
  ```

### Геопросторовий сервіс (Haversine Formula, $R = 6371$ км)

1. **Розрахунок відстані між двома точками:**
   - `GET /api/v1/geo/distance?lat1=49.84189&lon1=24.03159&lat2=49.84401&lon2=24.02625`
   ```json
   {
     "lat1": 49.84189,
     "lon1": 24.03159,
     "lat2": 49.84401,
     "lon2": 24.02625,
     "distance_km": 0.45,
     "unit": "km",
     "formula": "Haversine"
   }
   ```

2. **Фільтрація турів за радіусом (5 / 10 / 25 км):**
   - `POST /api/v1/geo/filter-tours`
   ```json
   {
     "user_latitude": 49.841893,
     "user_longitude": 24.031588,
     "radius_km": 10.0,
     "tours": [
       {
         "id": "tour-1",
         "title": "Оглядова екскурсія старим містом",
         "latitude": 49.844007,
         "longitude": 24.026245
       }
     ]
   }
   ```
   Повертає тури з умовою $d \le R$, доповнені полем `distance_km` і відсортовані від найближчого до найвіддаленішого.

---

## 🧪 Тестування

Запуск юніт-тестів бекенду:
```bash
cd backend
python -m unittest discover tests -v
```

Або через `pytest` (коли встановлено залежності):
```bash
cd backend
pytest -v
```

---

## 📚 Документація

- [ER-діаграма та специфікація БД](docs/ER_DIAGRAM.md)
- [DBML-схема для dbdiagram.io](docs/dbml_schema.dbml)

---

## 📄 Ліцензія

Проєкт розповсюджується під ліцензією [MIT](LICENSE).
