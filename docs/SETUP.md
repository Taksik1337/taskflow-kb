# Настройка окружения для автоматизации KCS

## 1. BookStack в Docker

```bash
docker compose up -d          # файл лежит в ПР7_BookStack/docker-compose.yml
```

BookStack поднимается на `http://localhost:8090`, база — MariaDB в отдельном контейнере.
Первый запуск занимает 1–2 минуты: выполняются миграции. Учётная запись администратора
по умолчанию: `admin@admin.com` / `password`.

Проверка:

```bash
curl -I http://localhost:8090/login     # ожидаем 200
```

## 2. Структура базы знаний

| Объект | Название | Назначение |
|---|---|---|
| Book | «Интеграционные тесты» | Раздел базы знаний |
| Chapter | «Практики и рецепты» | Сюда попадают статьи из Issue |
| Page | «Шаблон статьи KCS» | Эталон структуры: Проблема / Причина / Решение / Ссылки / Метки |

## 3. API-токен

1. Войти администратором → **Settings → Users → Admin**.
2. Блок **API Tokens** → **Create Token**.
3. Имя: `GitHub Actions`, срок действия — 1 год.
4. Скопировать **Token ID** и **Token Secret** (секрет показывается один раз).

Проверка токена:

```bash
curl -H "Authorization: Token <ID>:<SECRET>" http://localhost:8090/api/books
```

## 4. Секреты GitHub

Settings → Secrets and variables → Actions → New repository secret:

| Имя | Значение |
|---|---|
| `BOOKSTACK_URL` | `https://<публичный адрес BookStack>` |
| `BOOKSTACK_TOKEN_ID` | ID токена |
| `BOOKSTACK_TOKEN_SECRET` | секрет токена |
| `BOOKSTACK_CHAPTER_ID` | ID главы «Практики и рецепты» |

## 5. Сетевой доступ

GitHub-hosted раннер не видит `localhost`. Варианты:

1. **Публичный адрес.** Опубликовать BookStack через reverse-proxy (NGINX + домен) или
   туннель (`cloudflared tunnel --url http://localhost:8090`) и указать этот адрес в
   `BOOKSTACK_URL`.
2. **Self-hosted runner** в той же сети, что и BookStack: тогда `BOOKSTACK_URL` —
   внутренний адрес, а секреты не покидают инфраструктуру.

## 6. Локальная проверка без Actions

```bash
npm install
BOOKSTACK_URL=http://localhost:8090 \
BOOKSTACK_TOKEN_ID=<ID> \
BOOKSTACK_TOKEN_SECRET=<SECRET> \
BOOKSTACK_CHAPTER_ID=2 \
ISSUE_NUMBER=1 \
GITHUB_REPOSITORY=Taksik1337/taskflow-kb \
node scripts/issue-to-bookstack.js
```

Скрипт использует те же переменные, что и workflow, поэтому локальный прогон полностью
повторяет логику GitHub Action.

## 7. Шаблон Issue

Файл `.github/ISSUE_TEMPLATE/kcs.yml` создаёт форму с обязательными полями «Проблема»,
«Причина», «Решение» и необязательными «Ссылки», «Метки». Именно эти разделы попадают
в статью BookStack.
