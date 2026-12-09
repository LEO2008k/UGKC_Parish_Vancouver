# Парафія Покрови Пресвятої Богородиці УГКЦ • Ванкувер
### Holy Protection of the Mother of God UGCC Vancouver — Full Digital Ecosystem

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Live%20Hub-132C52?style=for-the-badge)](https://leo2008k.github.io/UGKC_Parish_Vancouver/)
[![OpenAPI 3.1](https://img.shields.io/badge/OpenAPI-3.1-C89B3C?style=for-the-badge)](./shared/openapi.yaml)

Монорепозиторій парафіяльної екосистеми, що поєднує функціонал **myParish** (розклад, новини, YouTube-трансляції, контакти) та **Amen** (бібліотека аудіо-молитов УГКЦ, таймер сну, офлайн-кеш, щоденні читання) із **4 незалежними нативними/спеціалізованими клієнтами** та **спільним бекендом у Podman на Raspberry Pi**.

---

## Архітектура екосистеми

| Компонент | Папка | Технології | Призначення |
| :--- | :--- | :--- | :--- |
| **Спільні контракти** | [`shared/`](./shared) | `design-tokens.json`, `openapi.yaml`, `generate_tokens.py` | 100% однаковий дизайн (`#132C52`, `#C89B3C`, `#FAF8F4`) і типізований API для всіх 4 клієнтів |
| **Бекенд + БД** | [`backend/`](./backend) | FastAPI, PostgreSQL 16, SQLAlchemy async, JWT RBAC, HTTP Range audio streaming, S3/R2 ready | Єдине джерело правди, хостинг аудіо й PDF, експорт `.ics` |
| **Клієнтський Web + Адмінка** | [`web/`](./web) | Next.js 15, TypeScript, Tailwind CSS | Парафіяльний вебпортал (`/`, `/pray`, `/live`, `/calendar`, `/news`) та **Адмін-панель священника** (`/admin`) |
| **Apple (iPhone, iPad, Mac)** | [`ios/`](./ios) | Native Swift + SwiftUI, `AVFoundation`, `MPNowPlayingInfoCenter`, `NavigationSplitView` | Фонове аудіо, Lock Screen / CarPlay, планшетний режим, офлайн-кеш |
| **Android (Телефони й планшети)** | [`android/`](./android) | Native Kotlin + Jetpack Compose (Material 3), Media3 ExoPlayer, `NavigationRail` | Фонове аудіо, адаптивний інтерфейс планшетів, спільні токени |
| **Деплой у Podman** | [`deploy/podman/`](./deploy/podman) | `podman-compose.yml` (PostgreSQL + FastAPI + Next.js + Caddy) | Продакшн/LAN стек на Raspberry Pi (`192.168.4.10`) |
| **GitHub Pages портал** | [`docs/`](./docs) | Static HTML/CSS/JS + GitHub Actions `pages.yml` | Публічна вітрина проєкту, каталог застосунків, автоматичний фід GitHub Releases і комітів |

---

## Швидкий доступ (Raspberry Pi `192.168.4.10`)

- **Клієнтський вебзастосунок:** `http://192.168.4.10`
- **Адмін-панель священнослужителя:** `http://192.168.4.10/admin`
- **Swagger / OpenAPI документація:** `http://192.168.4.10/docs`
- **Healthcheck API:** `http://192.168.4.10/api/v1/health`

### Стартові облікові записи (авторизація по логіну або email + пароль; змініть у `deploy/podman/.env` для продакшну)
- **Адміністратор (`admin`):** логін `admin` (або `admin@ugccvancouver.ca`) / `PokrovaAdmin2026!`
- **Священник (`priest`):** логін `priest` (або `priest@ugccvancouver.ca`) / `PokrovaPriest2026!`
- **Парафіянин (`member`):** логін `parishioner` (або `member@ugccvancouver.ca`) / `Pokrova2026!`

### Гілки GitHub та автоматичне оновлення GitHub Pages
- `main` — спільні контракти (`shared/`), FastAPI бекенд (`backend/`), Next.js Web + Admin (`web/`), Podman деплой (`deploy/podman/`), портал GitHub Pages (`docs/`).
- `apple-app` — окрема гілка розробки й CI-збірок для нативного Apple застосунку (**iPhone, iPad, Mac** — Swift + SwiftUI).
- `android-app` — окрема гілка розробки й APK-збірок для нативного Android застосунку (**телефони й планшети** — Kotlin + Jetpack Compose).
- Сайт GitHub Pages (`https://leo2008k.github.io/UGKC_Parish_Vancouver/`) автоматично підтягує останні коміти по кожній гілці та релізи (APK/IPA) через GitHub API.

---

## Оновлення спільних дизайн-токенів

```bash
python3 shared/generate_tokens.py
```

Генерує одразу всі платформові файли:
- `web/src/styles/tokens.css`
- `docs/tokens.css`
- `ios/UGCCVancouver/Theme/Colors.swift`
- `android/app/src/main/java/ca/ugcc/vancouver/theme/Theme.kt`

---

## Деплой у Podman на Raspberry Pi

```bash
chmod +x deploy/podman/deploy-to-pi.sh
./deploy/podman/deploy-to-pi.sh
```

Або безпосередньо на Raspberry Pi:
```bash
cd ~/ugcc-parish/deploy/podman
podman-compose up -d --build
```
