# Логічна ER-схема бази даних GeoTour Data Exchange

> **Завдання:** GEOTOUR-16 / GEOTOUR-23  
> **Розділ методичних вказівок:** Розділ 5 (Етап 4.1)  
> **Призначення:** Забезпечення геофільтрації, підтримка подвійної системи координат, захист персональних даних (GDPR Data Governance) та аудит дій.

---

## 1. Візуальна ER-діаграма (Mermaid)

```mermaid
erDiagram
    users ||--o{ tours : "організовує (1:N, guide_id)"
    users ||--o{ bookings : "бронює (1:N, tourist_id)"
    tours ||--o{ bookings : "містить (1:N, tour_id)"
    users ||--o{ user_consents : "надає/відкликає (1:N, user_id)"
    users ||--o{ audit_logs : "генерує дію (0..1:N, user_id)"

    users {
        uuid id PK "Унікальний ID"
        varchar email UK "Email користувача"
        varchar password_hash "Хеш пароля"
        varchar full_name "ПІБ"
        user_role_enum role "tourist | guide | admin"
        timestamptz created_at "Дата реєстрації"
    }

    tours {
        uuid id PK "Унікальний ID туру"
        uuid guide_id FK "ID гіда (users.id)"
        varchar title "Назва туру"
        text description "Опис"
        numeric price "Вартість"
        numeric duration_hours "Тривалість"
        boolean is_active "Активний/неактивний"
        varchar approx_area_name "ПУБЛІЧНО: Назва орієнтовної зони"
        double approx_lat "ПУБЛІЧНО: Орієнтовна широта (Haversine)"
        double approx_lon "ПУБЛІЧНО: Орієнтовна довгота (Haversine)"
        varchar exact_address "ЗАКРИТО: Точна адреса збору"
        double exact_lat "ЗАКРИТО: Точна широта"
        double exact_lon "ЗАКРИТО: Точна довгота"
        timestamptz created_at "Дата створення"
    }

    bookings {
        uuid id PK "Унікальний ID бронювання"
        uuid tour_id FK "ID туру (tours.id)"
        uuid tourist_id FK "ID туриста (users.id)"
        booking_status_enum status "pending | confirmed | cancelled | completed"
        timestamptz created_at "Дата бронювання"
    }

    user_consents {
        uuid id PK "Унікальний ID згоди"
        uuid user_id FK "ID користувача (users.id)"
        consent_type_enum consent_type "GEOLOCATION | MARKETING | DATA_PROCESSING"
        boolean is_granted "Прапорець активності згоди"
        timestamptz granted_at "Час надання згоди"
        timestamptz revoked_at "Час відкликання згоди"
        timestamptz created_at "Дата запису"
    }

    audit_logs {
        uuid id PK "Унікальний ID логу"
        timestamptz timestamp "Часова мітка події"
        varchar event_type "Тип події (ACCESS_EXACT_LOCATION тощо)"
        uuid user_id FK "ID користувача (nullable)"
        jsonb action_details "Структуровані параметри події"
        varchar ip_anonymized "Анонімізована IP-адреса (GDPR)"
    }
```

---

## 2. Відповідність критеріям готовності (Acceptance Criteria)

### 2.1. Бізнес-таблиці та сутності аудиту/згоди (Data Governance)
- **Бізнес-контур:**
  - `users`: автентифікація та рольовий доступ RBAC (`tourist`, `guide`, `admin`).
  - `tours`: каталог турів із географічними даними та параметрами тривалості/вартості.
  - `bookings`: життєвий цикл замовлень (`pending` $\to$ `confirmed` $\to$ `completed` / `cancelled`).
- **Контур безпеки та комплаєнсу (Data Governance):**
  - `user_consents`: облік явної інформованої згоди суб'єкта даних на обробку геолокації (`GEOLOCATION`) відповідно до GDPR. Підтримує фіксацію часу надання (`granted_at`) та відкликання (`revoked_at`).
  - `audit_logs`: незмінний журнал аудиту доступу до персональних даних та чутливих точних координат, з обов'язковою анонімізацією IP (`ip_anonymized`, наприклад `194.44.112.xxx`).

### 2.2. Подвійна система координат туру (Dual-Coordinate Architecture)
Для захисту приватності організаторів і комерційної таємниці точок маршруту таблиця `tours` містить два окремі шари координат:
1. **Публічні орієнтовні координати:**
   - `approx_area_name` (наприклад, *"Центр Львова, площа Ринок"*);
   - `approx_lat`, `approx_lon` (координати центрального орієнтира району).
   - **Доступ:** Відкритий для всіх неавторизованих і авторизованих туристів. Використовуються алгоритмом **Haversine** (GEOTOUR-24) для швидкої радіусної фільтрації (5, 10, 25 км).
2. **Закриті точні координати:**
   - `exact_address` (наприклад, *"вул. Вірменська, 35, внутрішній дворик"*);
   - `exact_lat`, `exact_lon` (точні GPS-координати точки старту).
   - **Доступ:** Закритий політикою RBAC. Надається виключно **гіду-автору туру** або **туристам із підтвердженим статусом бронювання** (`bookings.status = 'confirmed'`). Будь-який доступ до точних координат обов'язково фіксується у `audit_logs`.

### 2.3. Узгодженість із контрактом даних (Data Contract)
- **Первинні ключі:** Уніфіковані у форматі `UUID v4` для запобігання перебору ідентифікаторів (enumeration attacks).
- **Зовнішні ключі:**
  - `ON DELETE RESTRICT` для зв'язків турів і замовлень (захист фінансово-облікових даних від випадкового каскадного видалення).
  - `ON DELETE CASCADE` для згод користувача (`user_consents`) при реалізації права на забуття (*Right to be Forgotten*).
  - `ON DELETE SET NULL` для логів аудиту (`audit_logs.user_id`), щоб зберегти факт події безпеки навіть після видалення облікового запису користувача.
- **Індексація:**
  - Композитний індекс на `(approx_lat, approx_lon)` для миттєвої фільтрації за координатами.
  - GIN-індекс на поле `action_details (JSONB)` у таблиці `audit_logs` для швидкого аналізу інцидентів безпеки.

---

## 3. Як переглянути та редагувати схему у графічних редакторах:

### Варіант А. Через dbdiagram.io (Рекомендовано)
1. Відкрийте онлайн-редактор [dbdiagram.io](https://dbdiagram.io).
2. Скопіюйте вміст файлу `docs/dbml_schema.dbml` із репозиторію та вставте його в ліву панель редактора.
3. Діаграма побудується автоматично з усіма зв'язками, ключами та описами.
4. У правому верхньому кутку натисніть **Export** $\to$ **Export to PDF / PNG** для збереження у звіт.

### Варіант Б. Через draw.io
1. Відкрийте [app.diagrams.net (draw.io)](https://app.diagrams.net).
2. Натисніть **Arrange** $\to$ **Insert** $\to$ **Advanced** $\to$ **Mermaid**.
3. Вставте блок Mermaid-коду з розділу 1 цього файлу.
