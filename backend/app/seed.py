from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import hash_password
from app.config import get_settings
from app.models import (
    AudioPrayer,
    DailyReading,
    LivestreamArchive,
    LivestreamConfig,
    NewsPost,
    ParishEvent,
    User,
)
from app.storage import MediaStorage


async def seed_initial_data(db: AsyncSession) -> None:
    settings = get_settings()
    storage = MediaStorage()

    # 1. Bootstrap Clergy & Admin users ONLY when explicitly configured via .env (never hardcoded in repo)
    if settings.default_admin_email and settings.default_admin_password:
        existing_admin = (
            await db.execute(select(User).where(User.email == settings.default_admin_email.lower()))
        ).scalar_one_or_none()
        if not existing_admin:
            db.add(
                User(
                    username="admin",
                    email=settings.default_admin_email.lower(),
                    full_name="Адміністратор Парафії Покрови",
                    role="admin",
                    password_hash=hash_password(settings.default_admin_password),
                )
            )

    if settings.default_priest_email and settings.default_priest_password:
        existing_priest = (
            await db.execute(select(User).where(User.email == settings.default_priest_email.lower()))
        ).scalar_one_or_none()
        if not existing_priest:
            db.add(
                User(
                    username="priest",
                    email=settings.default_priest_email.lower(),
                    full_name="о. Настоятель (Holy Protection UGCC)",
                    role="priest",
                    password_hash=hash_password(settings.default_priest_password),
                )
            )

    # 2. Seed Audio Prayers (Amen-style Byzantine UGCC Prayer Library)
    prayer_count = (await db.execute(select(AudioPrayer))).scalars().first()
    if not prayer_count:
        morning_wav = storage.ensure_sample_chime("morning-prayers-sample.wav", 392.0, 5.0)
        rosary_wav = storage.ensure_sample_chime("rosary-joyful-sample.wav", 329.63, 5.0)
        evening_wav = storage.ensure_sample_chime("evening-prayers-sample.wav", 293.66, 5.0)
        akathist_wav = storage.ensure_sample_chime("pokrova-akathist-sample.wav", 440.0, 5.0)
        confession_wav = storage.ensure_sample_chime("examination-sample.wav", 261.63, 5.0)

        prayers = [
            AudioPrayer(
                category="morning",
                duration_sec=420,
                title_uk="Ранкові молитви УГКЦ",
                title_en="UGCC Morning Prayers",
                speaker_uk="Парафіяльний читець • Ванкувер",
                speaker_en="Parish Cantor • Vancouver",
                audio_url_uk=morning_wav,
                audio_url_en=morning_wav,
                text_uk=(
                    "В ім’я Отця, і Сина, і Святого Духа. Амінь.\n\n"
                    "Царю небесний, Утішителю, Душе істини, що всюди єси і все наповняєш, "
                    "Скарбе дібр і життя Подателю, прийди і вселися в нас, і очисти нас від усякої скверни, "
                    "і спаси, Благий, душі наші.\n\n"
                    "Отче наш, Ти, що єси на небесах, нехай святиться ім’я Твоє, нехай прийде Царство Твоє, "
                    "нехай буде воля Твоя, як на небі, так і на землі..."
                ),
                text_en=(
                    "In the name of the Father, and of the Son, and of the Holy Spirit. Amen.\n\n"
                    "Heavenly King, Advocate, Spirit of Truth, Who are everywhere present and fill all things, "
                    "Treasury of Blessings and Bestower of Life, come and dwell within us; cleanse us of all "
                    "that defiles us, and, O Good One, save our souls.\n\n"
                    "Our Father, Who art in heaven, hallowed be Thy name; Thy kingdom come; Thy will be done "
                    "on earth as it is in heaven..."
                ),
            ),
            AudioPrayer(
                category="rosary",
                duration_sec=1140,
                title_uk="Вервиця — Радісні таїнства",
                title_en="The Holy Rosary — Joyful Mysteries",
                speaker_uk="Спільнота Матерів у Молитві",
                speaker_en="Mothers in Prayer Community",
                audio_url_uk=rosary_wav,
                audio_url_en=rosary_wav,
                text_uk=(
                    "1. Благовіщення Пресвятої Богородиці (Лк. 1:26–38)\n"
                    "2. Відвідини святої Єлизавети (Лк. 1:39–56)\n"
                    "3. Різдво Господа нашого Ісуса Христа (Лк. 2:1–20)\n"
                    "4. Стрітення Господнє у храмі (Лк. 2:22–38)\n"
                    "5. Віднайдення Ісуса у храмі (Лк. 2:41–52)\n\n"
                    "Богородице Діво, радуйся, благодатная Маріє, Господь з Тобою..."
                ),
                text_en=(
                    "1. The Annunciation to the Theotokos (Luke 1:26–38)\n"
                    "2. The Visitation to St. Elizabeth (Luke 1:39–56)\n"
                    "3. The Nativity of Our Lord Jesus Christ (Luke 2:1–20)\n"
                    "4. The Presentation in the Temple (Luke 2:22–38)\n"
                    "5. The Finding of Jesus in the Temple (Luke 2:41–52)\n\n"
                    "Rejoice, O Virgin Theotokos, Mary full of grace, the Lord is with you..."
                ),
            ),
            AudioPrayer(
                category="akathist",
                duration_sec=960,
                title_uk="Молитва до Покрови Пресвятої Богородиці",
                title_en="Prayer to the Holy Protection of the Mother of God",
                speaker_uk="Хор Парафії Покрови • Ванкувер",
                speaker_en="Holy Protection Parish Choir • Vancouver",
                audio_url_uk=akathist_wav,
                audio_url_en=akathist_wav,
                text_uk=(
                    "Під Твою милість прибігаємо, Богородице Діво, молитвами нашими в скорботах не погорди, "
                    "але від бід ізбав нас, єдина чиста і благословенна.\n\n"
                    "Пресвятая Богородице, Покрово наша, покрий чесним Твоїм омофором Україну, "
                    "нашу парафію у Ванкувері та всі наші родини."
                ),
                text_en=(
                    "Beneath your compassion we take refuge, O Virgin Theotokos: do not despise our petitions "
                    "in time of trouble, but rescue us from dangers, only pure and blessed one.\n\n"
                    "Most Holy Theotokos, our Protection, shelter Ukraine, our Vancouver parish, and all "
                    "our families beneath your sacred veil."
                ),
            ),
            AudioPrayer(
                category="evening",
                duration_sec=360,
                title_uk="Вечірні молитви та спокій перед сном",
                title_en="Evening Prayers & Peaceful Rest",
                speaker_uk="Отець настоятель",
                speaker_en="Parish Pastor",
                audio_url_uk=evening_wav,
                audio_url_en=evening_wav,
                text_uk=(
                    "Боже вічний і Царю всякого творіння, що сподобив мене дожити до цієї години, "
                    "прости мені гріхи, які я вчинив сьогодні ділом, словом і думкою, і очисти, Господи, "
                    "смиренну душу мою від усякої скверни плоті і духа..."
                ),
                text_en=(
                    "O Eternal God and King of all creation, Who have granted me to arrive at this hour, "
                    "forgive me the sins that I have committed today in deed, word, and thought, and cleanse, "
                    "O Lord, my humble soul from all defilement of flesh and spirit..."
                ),
            ),
            AudioPrayer(
                category="confession",
                duration_sec=540,
                title_uk="Іспит сумління перед Святою Сповіддю",
                title_en="Examination of Conscience for Confession",
                speaker_uk="Духовний провід УГКЦ",
                speaker_en="UGCC Spiritual Guidance",
                audio_url_uk=confession_wav,
                audio_url_en=confession_wav,
                text_uk=(
                    "Повільно розваж над десятьма Божими заповідями та заповідями любові до Бога і ближнього. "
                    "Проси Святого Духа про світло правди, щирий жаль та постанову поправи."
                ),
                text_en=(
                    "Prayerfully reflect on the Ten Commandments and the Gospel call to love God and neighbor. "
                    "Ask the Holy Spirit for light, sincere contrition, and a firm purpose of amendment."
                ),
            ),
        ]
        db.add_all(prayers)

    # 3. Seed Daily Liturgical Readings
    reading_exists = (await db.execute(select(DailyReading))).scalars().first()
    if not reading_exists:
        today = date.today()
        daily_wav = storage.ensure_sample_chime("daily-reflection-sample.wav", 349.23, 4.0)
        readings = [
            DailyReading(
                reading_date=today,
                feast_uk="Зачаття святої Анни (Непорочне Зачаття Пресвятої Богородиці)",
                feast_en="Conception by St. Anne (Immaculate Conception of the Theotokos)",
                fast_level="none",
                epistle_uk="Гал. 4:22–31",
                epistle_en="Galatians 4:22–31",
                gospel_uk="Лк. 8:16–21",
                gospel_en="Luke 8:16–21",
                reflection_uk="Господь кличе нас бути носіями світла Євангелія у щоденному житті. Слухати Боже Слово і виконувати його — це шлях до справжньої духовної родини з Христом.",
                reflection_en="The Lord calls us to bear the light of the Gospel in daily life. Hearing the Word of God and living it unites us closely to Christ.",
                audio_reflection_url=daily_wav,
            ),
            DailyReading(
                reading_date=today + timedelta(days=1),
                feast_uk="Святих мучеників Мини, Єрмогена і Євграфа",
                feast_en="Holy Martyrs Menas, Hermogenes, and Eugraphus",
                fast_level="no_meat",
                epistle_uk="2 Тим. 1:1–2, 8–18",
                epistle_en="2 Timothy 1:1–2, 8–18",
                gospel_uk="Лк. 19:37–44",
                gospel_en="Luke 19:37–44",
                reflection_uk="Нехай молитва й піст у Різдвяний час допомагають нам зберегти мир серця та вдячність Богові.",
                reflection_en="May prayer and fasting during the Nativity Fast cultivate peace of heart and gratitude toward God.",
                audio_reflection_url=daily_wav,
            ),
            DailyReading(
                reading_date=date(2026, 12, 24),
                feast_uk="Навечір’я Різдва Христового (Святвечір)",
                feast_en="Eve of the Nativity of Our Lord (Christmas Eve)",
                fast_level="strict",
                epistle_uk="Євр. 1:1–12",
                epistle_en="Hebrews 1:1–12",
                gospel_uk="Лк. 2:1–20",
                gospel_en="Luke 2:1–20",
                reflection_uk="З нами Бог! Збираємося на Велике Повечір’я з Литією та готуємо серця до зустрічі Новонародженого Спасителя.",
                reflection_en="God is with us! We gather for Great Compline with Lytia and prepare our hearts to welcome the Newborn Savior.",
                audio_reflection_url=daily_wav,
            ),
            DailyReading(
                reading_date=date(2026, 12, 25),
                feast_uk="Різдво Господа Бога і Спаса нашого Ісуса Христа",
                feast_en="The Nativity of Our Lord, God, and Savior Jesus Christ",
                fast_level="none",
                epistle_uk="Гал. 4:4–7",
                epistle_en="Galatians 4:4–7",
                gospel_uk="Мт. 2:1–12",
                gospel_en="Matthew 2:1–12",
                reflection_uk="Христос Рождається! Славімо Його!",
                reflection_en="Christ is Born! Glorify Him!",
                audio_reflection_url=daily_wav,
            ),
        ]
        db.add_all(readings)

    # 4. Seed Parish Calendar & 2026-2027 Nativity-Theophany Schedule (Vancouver PST = UTC-8)
    event_exists = (await db.execute(select(ParishEvent))).scalars().first()
    if not event_exists:
        pst = timezone(timedelta(hours=-8))
        now_local = datetime.now(pst)
        next_sunday = now_local + timedelta(days=(6 - now_local.weekday()) % 7 or 7)
        sun_date = next_sunday.date()

        events = [
            ParishEvent(
                title_uk="Недільна Утреня (англійською)",
                title_en="Sunday Matins (English)",
                description_uk="Молитва Недільної Утрені у Соборі Пресвятої Євхаристії.",
                description_en="Sunday Matins service at Holy Eucharist Ukrainian Catholic Cathedral.",
                start_time=datetime(sun_date.year, sun_date.month, sun_date.day, 8, 0, tzinfo=pst),
                end_time=datetime(sun_date.year, sun_date.month, sun_date.day, 8, 50, tzinfo=pst),
                category="liturgy",
                liturgical_language="ENG",
                is_feast=False,
            ),
            ParishEvent(
                title_uk="Божественна Літургія (англійською)",
                title_en="Sunday Divine Liturgy (English)",
                description_uk="Недільна Божественна Літургія англійською мовою з онлайн-трансляцією на YouTube @HolyEucharistCathedral.",
                description_en="Sunday Divine Liturgy in English, streamed live on @HolyEucharistCathedral.",
                start_time=datetime(sun_date.year, sun_date.month, sun_date.day, 9, 0, tzinfo=pst),
                end_time=datetime(sun_date.year, sun_date.month, sun_date.day, 10, 10, tzinfo=pst),
                category="liturgy",
                liturgical_language="ENG",
                is_feast=False,
            ),
            ParishEvent(
                title_uk="Божественна Літургія (українською)",
                title_en="Sunday Divine Liturgy (Ukrainian)",
                description_uk="Урочиста недільна Божественна Літургія українською мовою. Хор «Svitlo» та спільнота собору.",
                description_en="Solemn Sunday Divine Liturgy in Ukrainian with Choir 'Svitlo' and fellowship.",
                start_time=datetime(sun_date.year, sun_date.month, sun_date.day, 10, 30, tzinfo=pst),
                end_time=datetime(sun_date.year, sun_date.month, sun_date.day, 12, 0, tzinfo=pst),
                category="liturgy",
                liturgical_language="UKR",
                is_feast=False,
            ),
            ParishEvent(
                title_uk="Велика Вечірня (Субота)",
                title_en="Great Vespers (Saturday)",
                description_uk="Суботня Велика Вечірня напередодні неділі о 18:00.",
                description_en="Saturday evening Great Vespers at 6:00 PM.",
                start_time=datetime(sun_date.year, sun_date.month, sun_date.day, 18, 0, tzinfo=pst) - timedelta(days=1),
                end_time=datetime(sun_date.year, sun_date.month, sun_date.day, 19, 0, tzinfo=pst) - timedelta(days=1),
                category="liturgy",
                liturgical_language="UKR / ENG",
                is_feast=False,
            ),
            ParishEvent(
                title_uk="Святвечір: Велике Повечір’я з Литією",
                title_en="Christmas Eve: Great Compline with Lytia",
                description_uk="Урочисте богослужіння Навечір’я Різдва Христового з колядками.",
                description_en="Solemn Christmas Eve Vigil service with traditional Ukrainian carols.",
                start_time=datetime(2026, 12, 24, 17, 0, tzinfo=pst),
                end_time=datetime(2026, 12, 24, 18, 30, tzinfo=pst),
                category="feast",
                liturgical_language="UKR / ENG",
                is_feast=True,
            ),
            ParishEvent(
                title_uk="Різдво Христове — Святкова Божественна Літургія",
                title_en="Nativity of Our Lord — Festive Divine Liturgy",
                description_uk="Святкова Різдвяна Літургія та спільна коляда парафії Покрови у Ванкувері.",
                description_en="Festive Christmas Day Divine Liturgy and parish caroling at Holy Protection Vancouver.",
                start_time=datetime(2026, 12, 25, 10, 0, tzinfo=pst),
                end_time=datetime(2026, 12, 25, 11, 45, tzinfo=pst),
                category="feast",
                liturgical_language="UKR / ENG",
                is_feast=True,
            ),
            ParishEvent(
                title_uk="Собор Пресвятої Богородиці",
                title_en="Synaxis of the Mother of God",
                description_uk="Божественна Літургія другого дня Різдва Христового.",
                description_en="Divine Liturgy on the Second Day of Christmas.",
                start_time=datetime(2026, 12, 26, 10, 0, tzinfo=pst),
                end_time=datetime(2026, 12, 26, 11, 15, tzinfo=pst),
                category="feast",
                liturgical_language="UKR / ENG",
                is_feast=True,
            ),
            ParishEvent(
                title_uk="Обрізання Господнє та св. Василія Великого (Новий рік)",
                title_en="Circumcision of Our Lord & St. Basil the Great (New Year)",
                description_uk="Божественна Літургія св. Василія Великого та подячний молебень на Новий 2027 рік.",
                description_en="Divine Liturgy of St. Basil the Great and Thanksgiving Moleben for the New Year 2027.",
                start_time=datetime(2027, 1, 1, 10, 0, tzinfo=pst),
                end_time=datetime(2027, 1, 1, 11, 30, tzinfo=pst),
                category="feast",
                liturgical_language="UKR / ENG",
                is_feast=True,
            ),
            ParishEvent(
                title_uk="Богоявлення (Йордан) та Велике Водосвяття",
                title_en="Theophany (Epiphany) & Great Blessing of Water",
                description_uk="Святкова Божественна Літургія та Чин Великого Освятіння Води. Приносьте посуд для свяченої води.",
                description_en="Festive Divine Liturgy followed by the Great Blessing of Water. Please bring containers for holy water.",
                start_time=datetime(2027, 1, 6, 10, 0, tzinfo=pst),
                end_time=datetime(2027, 1, 6, 12, 0, tzinfo=pst),
                category="feast",
                liturgical_language="UKR / ENG",
                is_feast=True,
            ),
            ParishEvent(
                title_uk="Парафіяльна Просфора та Різдвяний обід",
                title_en="Annual Parish Prosphora & Christmas Banquet",
                description_uk="Спільний святковий обід, вертеп парафіяльної школи та колядки у парафіяльному залі.",
                description_en="Community Christmas banquet, parish school Vertep play, and caroling in the parish hall.",
                start_time=datetime(2027, 1, 10, 12, 30, tzinfo=pst),
                end_time=datetime(2027, 1, 10, 15, 30, tzinfo=pst),
                category="community",
                liturgical_language="UKR / ENG",
                is_feast=False,
            ),
        ]
        db.add_all(events)

    # 5. Seed News Posts (HEUCC New Westminster)
    news_exists = (await db.execute(select(NewsPost))).scalars().first()
    if not news_exists:
        posts = [
            NewsPost(
                title_uk="Літургійний розклад Собору Пресвятої Євхаристії (HEUCC)",
                title_en="Holy Eucharist Cathedral Weekly & Feast Liturgical Schedule",
                body_uk=(
                    "Дорогі віряни! Українська Греко-Католицька Церква вітає вас у Британській Колумбії!\n\n"
                    "• Неділя: 8:00 Утреня (англ.) · 9:00 Літургія (англ.) · 10:30 Літургія (укр.)\n"
                    "• Щодня (Вт–Сб): 8:45 Божественна Літургія (укр./англ.)\n"
                    "• Субота: 18:00 Велика Вечірня\n\n"
                    "Адреса: 501 4th Avenue, New Westminster, BC V3L 1P3 · heucc.co/uk"
                ),
                body_en=(
                    "Dear Parishioners! The Ukrainian Catholic Church welcomes you to British Columbia!\n\n"
                    "• Sundays: 8:00 AM Matins (EN) · 9:00 AM Divine Liturgy (EN) · 10:30 AM Divine Liturgy (UK)\n"
                    "• Daily (Tue–Sat): 8:45 AM Divine Liturgy (EN/UK)\n"
                    "• Saturdays: 6:00 PM Great Vespers\n\n"
                    "Address: 501 4th Avenue, New Westminster, BC V3L 1P3 · heucc.co"
                ),
                category="announcement",
                pinned=True,
                author_name="Канцелярія Собору Пресвятої Євхаристії",
            ),
            NewsPost(
                title_uk="Прямі трансляції YouTube @HolyEucharistCathedral та духовні роздуми",
                title_en="YouTube Livestreams @HolyEucharistCathedral & Daily Reflections",
                body_uk=(
                    "Долучайтеся щодня до Божественних Літургій, Молебнів та серії роздумів «Святість через Дар Слова» "
                    "на офіційному YouTube-каналі нашого собору прямо у вкладці «Трансляції»."
                ),
                body_en=(
                    "Join us daily for Divine Liturgies, Emmanuel Molebens, and spiritual reflections on our official "
                    "cathedral YouTube channel directly in the Live Streams tab."
                ),
                category="community",
                pinned=False,
                author_name="Духовенство HEUCC",
            ),
            NewsPost(
                title_uk="Життя парафії: Школа «Рідне Слово», Хор «Svitlo» та Іконописна школа",
                title_en="Parish Life: School 'RidneSlovo', Choir 'Svitlo' & Iconography School",
                body_uk=(
                    "Запрошуємо родини, молодь і дітей до участі в активних спільнотах собору: "
                    "Школа «Рідне Слово», хор «Svitlo», вівтарна дружина, іконописна та художня школа, "
                    "зустрічі жінок, чоловіча група та допомога новоприбулим."
                ),
                body_en=(
                    "We warmly invite families, youth, and children to join our vibrant cathedral ministries: "
                    "School 'RidneSlovo', Choir 'Svitlo', Altar Servers, Iconography & Art School, Women's & Men's Groups, "
                    "and Newcomer Support."
                ),
                category="community",
                pinned=False,
                author_name="Спільнота HEUCC",
            ),
        ]
        db.add_all(posts)

    # 6. Seed Real @HolyEucharistCathedral Livestream Config + Real YouTube Archive
    live_cfg = (await db.execute(select(LivestreamConfig).where(LivestreamConfig.id == 1))).scalar_one_or_none()
    if not live_cfg:
        db.add(
            LivestreamConfig(
                id=1,
                is_live=False,
                youtube_url="https://www.youtube.com/watch?v=ZjsTbgcUrQs",
                channel_url="https://www.youtube.com/@HolyEucharistCathedral/streams",
                title_uk="Божественна Літургія — Собор Пресвятої Євхаристії (HEUCC)",
                title_en="Divine Liturgy — Holy Eucharist Ukrainian Catholic Cathedral",
            )
        )

    archive_exists = (await db.execute(select(LivestreamArchive))).scalars().first()
    if not archive_exists:
        now = datetime.now(timezone.utc)
        db.add_all(
            [
                LivestreamArchive(
                    title_uk="Божественна Літургія / Divine Liturgy — 9 грудня",
                    title_en="Divine Liturgy / Божественна Літургія — Dec 9",
                    youtube_url="https://www.youtube.com/watch?v=ZjsTbgcUrQs",
                    recorded_at=now,
                ),
                LivestreamArchive(
                    title_uk="День 25 — Святість через Дар Слова",
                    title_en="Day 25 — Holiness through the Gift of the Word",
                    youtube_url="https://www.youtube.com/watch?v=-QxUk1F-Hg8",
                    recorded_at=now - timedelta(hours=2),
                ),
                LivestreamArchive(
                    title_uk="Молебень Еммануїлу / Emmanuel Moleben — 8 грудня",
                    title_en="Emmanuel Moleben — Dec 8",
                    youtube_url="https://www.youtube.com/watch?v=IUDv_anazNI",
                    recorded_at=now - timedelta(days=1),
                ),
                LivestreamArchive(
                    title_uk="Божественна Літургія / Divine Liturgy — 8 грудня",
                    title_en="Divine Liturgy / Божественна Літургія — Dec 8",
                    youtube_url="https://www.youtube.com/watch?v=t9cFdZSyXVo",
                    recorded_at=now - timedelta(days=1, hours=4),
                ),
            ]
        )

    await db.commit()
