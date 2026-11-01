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
└── src/                     # Вихідний код бекенд-сервісу
    ├── __init__.py
    ├── main.py              # Точка входу FastAPI додатку
    ├── api/                 # Ендпоінти маршрутизації (Routers)
    │   ├── __init__.py
    │   └── health.py        # Ендпоінт перевірки здоров'я (/health)
    ├── models/              # Схеми та моделі даних (Pydantic / ORM)
    │   ├── __init__.py
    │   └── health.py
    ├── services/            # Бізнес-логіка та георозрахунки
    │   └── __init__.py
    ├── governance/          # Модуль RBAC, валідація Consent та Audit Log
    │   └── __init__.py
    └── db/                  # Підключення до БД, сесії та міграції
        └── __init__.py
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

## 📄 Ліцензія

Проєкт розповсюджується під ліцензією [MIT](LICENSE).
