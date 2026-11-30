"""Idempotent database seeder with reference GeoTour Lviv & region test data (Section 7)."""

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.db_models import (
    ConsentType,
    Tour,
    User,
    UserConsent,
    UserRole,
)
from src.services.auth_service import hash_password

DEFAULT_DEMO_PASSWORD = "password123"
SEED_CONSENT_TOKEN = "cns_geo_98a7f6e5d4c3b2a1"

SEED_USERS = [
    {
        "id": "usr_tourist_01",
        "email": "olena.tourist@example.com",
        "full_name": "Олена Мельник",
        "nickname": "@olena_lviv",
        "phone": "+380631112233",
        "role": UserRole.TOURIST,
        "verified": True,
    },
    {
        "id": "usr_guide_01",
        "email": "ivan.guide@example.com",
        "full_name": "Іван Ковальчук",
        "nickname": "@ivan_guide",
        "phone": "+380501234567",
        "role": UserRole.GUIDE,
        "verified": True,
    },
    {
        "id": "usr_guide_02",
        "email": "maria.tours@example.com",
        "full_name": "Марія Савченко",
        "nickname": "@maria_tours",
        "phone": "+380679876543",
        "role": UserRole.GUIDE,
        "verified": True,
    },
    {
        "id": "usr_admin_01",
        "email": "admin.governance@geotour.local",
        "full_name": "Дмитро Кукуляк",
        "nickname": "@governance_admin",
        "phone": None,
        "role": UserRole.GOVERNANCE_ADMIN,
        "verified": True,
    },
]

SEED_TOURS = [
    {
        "id": "tour_101",
        "guide_id": "usr_guide_01",
        "title": "Таємниці підземель старого міста",
        "description": (
            "Пішохідна мандрівка найдавнішими підземеллями Львова: Домініканський монастир, "
            "підвали Аптеки-музею та середньовічні легенди Площі Ринок."
        ),
        "category": "historical",
        "language": "uk",
        "city": "Львів",
        "duration_hours": 2.5,
        "max_group_size": 12,
        "price": 350.0,
        "currency": "UAH",
        "rating": 4.9,
        "reviews_count": 48,
        "image_url": "https://images.unsplash.com/photo-1555992336-03a23c7b20ee?auto=format&fit=crop&w=900&q=80",
        "approx_area_name": "Площа Ринок (орієнтовно)",
        "approx_lat": 49.8415,
        "approx_lon": 24.0322,
        "exact_address": "м. Львів, вул. Краківська, 5 (біля входу в кав'ярню)",
        "exact_lat": 49.842104,
        "exact_lon": 24.030512,
        "instructions": "Збір за 10 хвилин до початку біля зеленої вивіски кав'ярні. Гід триматиме прапорець GeoTour.",
    },
    {
        "id": "tour_102",
        "guide_id": "usr_guide_01",
        "title": "Панорамні краєвиди Високого Замку",
        "description": (
            "Підйом на оглядовий майданчик Замкової гори, історія заснування Львова "
            "та найкращі точки для панорамних світлин на заході сонця."
        ),
        "category": "hiking",
        "language": "uk",
        "city": "Львів",
        "duration_hours": 2.0,
        "max_group_size": 15,
        "price": 300.0,
        "currency": "UAH",
        "rating": 4.8,
        "reviews_count": 37,
        "image_url": "https://images.unsplash.com/photo-1519677100203-a0e668c92439?auto=format&fit=crop&w=900&q=80",
        "approx_area_name": "Парк «Високий Замок»",
        "approx_lat": 49.8480,
        "approx_lon": 24.0390,
        "exact_address": "м. Львів, вул. Замкова, 12 (біля кам'яних левів)",
        "exact_lat": 49.846812,
        "exact_lon": 24.036945,
        "instructions": "Одягніть зручне взуття для підйому бруківкою. Зустріч біля нижньої тераси парку.",
    },
    {
        "id": "tour_103",
        "guide_id": "usr_guide_02",
        "title": "Австрійська сецесія та дворики Нового Світу",
        "description": (
            "Архітектурна прогулянка тихими віллами Франківського району: вітражі, "
            "ковані балкони, таємні дворики та історії львівських митців початку ХХ ст."
        ),
        "category": "architecture",
        "language": "uk",
        "city": "Львів",
        "duration_hours": 3.0,
        "max_group_size": 10,
        "price": 450.0,
        "currency": "UAH",
        "rating": 4.9,
        "reviews_count": 29,
        "image_url": "https://images.unsplash.com/photo-1516550893923-42d28e5677af?auto=format&fit=crop&w=900&q=80",
        "approx_area_name": "Район Франківський (вул. Є. Коновальця)",
        "approx_lat": 49.8285,
        "approx_lon": 24.0062,
        "exact_address": "м. Львів, вул. Євгена Коновальця, 44 (біля входу в сквер)",
        "exact_lat": 49.827910,
        "exact_lon": 24.005180,
        "instructions": "Зупинка трамвая №2 поруч. Гід чекатиме біля кованої арки скверу.",
    },
    {
        "id": "tour_104",
        "guide_id": "usr_guide_02",
        "title": "Дерев'яне зодчество Шевченківського гаю",
        "description": (
            "Екскурсія музеєм народної архітектури та побуту просто неба серед пагорбів "
            "Кайзервальду: бойківські хати, давні дерев'яні церкви та ремесла."
        ),
        "category": "culture",
        "language": "uk",
        "city": "Львів",
        "duration_hours": 3.5,
        "max_group_size": 14,
        "price": 400.0,
        "currency": "UAH",
        "rating": 4.7,
        "reviews_count": 33,
        "image_url": "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=900&q=80",
        "approx_area_name": "Кайзервальд / Шевченківський гай",
        "approx_lat": 49.8442,
        "approx_lon": 24.0645,
        "exact_address": "м. Львів, вул. Чернеча Гора, 1 (головні ворота скансену)",
        "exact_lat": 49.843850,
        "exact_lon": 24.063120,
        "instructions": "Вхідний квиток до музею оплачується окремо на касі. Зустріч перед головною брамою.",
    },
    {
        "id": "tour_105",
        "guide_id": "usr_guide_01",
        "title": "Сосновий ліс та скелі Чортових скель у Винниках",
        "description": (
            "Активний південний трекінг лісопарком Винник до мальовничих пісковикових "
            "Чортових скель із краєвидами на околиці Львова."
        ),
        "category": "nature",
        "language": "uk",
        "city": "Львів",
        "duration_hours": 4.0,
        "max_group_size": 12,
        "price": 380.0,
        "currency": "UAH",
        "rating": 4.8,
        "reviews_count": 21,
        "image_url": "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=80",
        "approx_area_name": "м. Винники (лісопаркова зона)",
        "approx_lat": 49.8145,
        "approx_lon": 24.1290,
        "exact_address": "м. Винники, вул. Івана Франка, 53 (початок екостежки)",
        "exact_lat": 49.815200,
        "exact_lon": 24.127400,
        "instructions": "Візьміть воду (1 л) та трекінгове взуття. Парковка поруч із початком маршруту.",
    },
    {
        "id": "tour_106",
        "guide_id": "usr_guide_02",
        "title": "Середньовічні мури та замки Жовкви",
        "description": (
            "Одноденна поїздка до ренесансного «ідеального міста» Жовкви: Жовківський замок, "
            "Вічева площа, костел св. Лаврентія та дерев'яна церква зі списку ЮНЕСКО."
        ),
        "category": "historical",
        "language": "uk",
        "city": "Жовква",
        "duration_hours": 5.0,
        "max_group_size": 16,
        "price": 650.0,
        "currency": "UAH",
        "rating": 4.9,
        "reviews_count": 41,
        "image_url": "https://images.unsplash.com/photo-1533154683836-84ea7a0bc310?auto=format&fit=crop&w=900&q=80",
        "approx_area_name": "м. Жовква (Вічева площа)",
        "approx_lat": 50.0550,
        "approx_lon": 23.9700,
        "exact_address": "м. Жовква, пл. Вічева, 2 (центральний вхід до замку)",
        "exact_lat": 50.055610,
        "exact_lon": 23.969340,
        "instructions": "Зустріч біля арки Жовківського замку. Можливий спільний виїзд зі Львова за домовленістю.",
    },
    {
        "id": "tour_107",
        "guide_id": "usr_guide_01",
        "title": "Фортеця Тустань та водоспад Кам'янка",
        "description": (
            "Мандрівка в Сколівські Бескиди: унікальна наскельна фортеця IX–XVI ст. у с. Урич, "
            "водоспад Кам'янка, Журавлине озеро та карпатська кухня."
        ),
        "category": "nature",
        "language": "uk",
        "city": "Урич",
        "duration_hours": 8.0,
        "max_group_size": 14,
        "price": 950.0,
        "currency": "UAH",
        "rating": 5.0,
        "reviews_count": 64,
        "image_url": "https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=900&q=80",
        "approx_area_name": "с. Урич (ДІКЗ «Тустань»)",
        "approx_lat": 49.1885,
        "approx_lon": 23.4095,
        "exact_address": "с. Урич, вул. Тустанська, 14 (візит-центр)",
        "exact_lat": 49.189120,
        "exact_lon": 23.410250,
        "instructions": "Збір на парковці біля візит-центру ДІКЗ «Тустань». Візьміть вітрівку для гір.",
    },
]


async def seed_database(db: AsyncSession) -> None:
    """Insert reference users, active demo consent token, and 7 Lviv tours if missing."""
    demo_pw_hash = hash_password(DEFAULT_DEMO_PASSWORD)

    for u_data in SEED_USERS:
        existing = await db.execute(select(User).where(User.id == u_data["id"]))
        if not existing.scalar_one_or_none():
            db.add(
                User(
                    id=u_data["id"],
                    email=u_data["email"],
                    password_hash=demo_pw_hash,
                    full_name=u_data["full_name"],
                    nickname=u_data["nickname"],
                    phone=u_data["phone"],
                    role=u_data["role"],
                    verified=u_data["verified"],
                )
            )

    await db.flush()

    # Seed active geolocation consent token for usr_tourist_01
    existing_consent = await db.execute(
        select(UserConsent).where(UserConsent.consent_token == SEED_CONSENT_TOKEN)
    )
    if not existing_consent.scalar_one_or_none():
        now = datetime.now(timezone.utc)
        db.add(
            UserConsent(
                user_id="usr_tourist_01",
                consent_type=ConsentType.GEOLOCATION,
                consent_token=SEED_CONSENT_TOKEN,
                policy_version="v1.0",
                is_granted=True,
                granted_at=now,
            )
        )
        db.add(
            UserConsent(
                user_id="usr_tourist_01",
                consent_type=ConsentType.DATA_PROCESSING,
                policy_version="v1.0",
                is_granted=True,
                granted_at=now,
            )
        )

    # Seed 7 reference tours
    for t_data in SEED_TOURS:
        existing_tour = await db.execute(select(Tour).where(Tour.id == t_data["id"]))
        if not existing_tour.scalar_one_or_none():
            db.add(Tour(**t_data))

    await db.commit()
