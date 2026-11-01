# GeoTour Data Exchange Core (`geotour-data-exchange-core`)

Бекенд-сервіс обміну геопросторовими даними, управління згодою користувачів (Consent Management), аудиту дій та георозрахунків платформи **GeoTour**.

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

- **Мова програмування:** Python 3.12+
- **Вебфреймворк:** FastAPI (Uvicorn)
- **База даних:** PostgreSQL / PostGIS
- **Контейнеризація:** Docker & Docker Compose
- **Управління даними та валідація:** Pydantic v2, SQLAlchemy

---

## 📁 Структура проєкту

```text
geotour-data-exchange-core/
├── .gitignore               # Список ігнорованих файлів Git
├── LICENSE                  # MIT Ліцензія
├── README.md                # Документація проєкту
├── Dockerfile               # Інструкція побудови образу бекенду
├── docker-compose.yml       # Локальне розгортання бекенду та бази даних
├── requirements.txt         # Залежності Python
├── .env.example             # Приклад змінних оточення
├── docs/                    # Проєктна документація та схеми
│   ├── ER_DIAGRAM.md        # Специфікація та опис ER-схеми (Data Governance, Dual Coordinates)
│   └── dbml_schema.dbml     # Код схеми для швидкого імпорту в dbdiagram.io
└── src/                     # Вихідний код бекенд-сервісу
    ├── __init__.py
    ├── main.py              # Точка входу FastAPI додатку
    ├── api/                 # Ендпоінти маршрутизації (Routers)
    │   ├── __init__.py
    │   ├── health.py        # Ендпоінт перевірки здоров'я (/health)
    │   └── tours.py         # Ендпоінти георозрахунків та фільтрації (/api/v1/geo)
    ├── models/              # Схеми та моделі даних (Pydantic / ORM)
    │   ├── __init__.py
    │   ├── db_models.py     # SQLAlchemy ORM сутності (Users, Tours, Bookings, Consents, Audit)
    │   ├── health.py
    │   └── tour.py
    ├── services/            # Бізнес-логіка та георозрахунки
    │   ├── __init__.py
    │   └── geo_service.py   # Сервіс розрахунку відстані Haversine та фільтрації турів
    ├── governance/          # Модуль RBAC, валідація Consent та Audit Log
    │   └── __init__.py
    └── db/                  # Підключення до БД, сесії та міграції
        ├── __init__.py
        ├── session.py
        └── schema.sql       # Повний DDL скрипт PostgreSQL + PostGIS
```

---

## 🚀 Швидкий запуск

### Варіант 1. Запуск через Docker Compose (Рекомендовано)

Запуск сервісу та бази даних однією командою:

```bash
docker-compose up --build
```

Сервер буде доступний за адресою: [http://localhost:8000](http://localhost:8000)

Інтерактивна документація Swagger API: [http://localhost:8000/docs](http://localhost:8000/docs)

Зупинка контейнерів:
```bash
docker-compose down
```

---

### Варіант 2. Локальний запуск (без Docker)

1. **Створення та активація віртуального середовища:**
   ```bash
   # Windows
   python -m venv .venv
   .venv\Scripts\activate

   # Linux / macOS
   python3 -m venv .venv
   source .venv/bin/activate
   ```

2. **Встановлення залежностей:**
   ```bash
   pip install -r requirements.txt
   ```

3. **Запуск сервера розробки:**
   ```bash
   uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
   ```

---

## 🩺 Перевірка працездатності (Health Check)

Базовий ендпоінт для діагностики стану сервісу:

- **Метод:** `GET`
- **Шлях:** `/health`
- **Очікуваний статус:** `200 OK`
- **Тіло відповіді:**
  ```json
  {
    "status": "ok",
    "service": "GeoTour Data Exchange",
    "version": "0.1.0"
  }
  ```

Приклад перевірки через cURL:
```bash
curl http://localhost:8000/health
```

---

## 🌍 Геопросторовий сервіс (Haversine Formula)

Сервіс `src/services/geo_service.py` реалізує обчислення ортодромічної відстані між координатами туриста та туру за формулою **Haversine** ($R = 6371$ км) та швидку фільтрацію турів за радіусом.

### Ендпоінти API:

1. **Розрахунок відстані між двома координатами:**
   - **Метод:** `GET`
   - **Шлях:** `/api/v1/geo/distance?lat1=49.84189&lon1=24.03159&lat2=49.84401&lon2=24.02625`
   - **Відповідь:**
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

2. **Фільтрація турів за радіусом (5, 10, 25 км):**
   - **Метод:** `POST`
   - **Шлях:** `/api/v1/geo/filter-tours`
   - **Тіло запиту:**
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
   - **Результат:** тури відфільтровані за умовою $d \le R$ з доданим полем `distance_km`, відсортовані за зростанням відстані від найближчого до найвіддаленішого.

---

## 🧪 Запуск тестів

Запуск повного набору юніт-тестів:
```bash
python -m unittest discover tests -v
```

---

## 📄 Ліцензія

Проєкт розповсюджується під ліцензією [MIT](LICENSE).
