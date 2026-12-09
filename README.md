# База знаний TaskFlow: Issue → BookStack (KCS)

Репозиторий автоматизирует ведение базы знаний по методологии **KCS**: каждая новая
задача (Issue) в GitHub превращается в статью BookStack по шаблону «Проблема → Причина →
Решение → Ссылки → Метки», а изменения и закрытие задачи обновляют статью.

## Состав

```
.github/workflows/issue-to-bookstack.yml   GitHub Action: события issues opened/edited/closed
scripts/issue-to-bookstack.js              логика: Issue → Markdown → HTML (marked) → BookStack API
templates/kcs-template.md                  шаблон Issue в формате KCS
templates/issue-template.yml               YAML-версия шаблона для GitHub (config.yml)
docs/SETUP.md                              пошаговая настройка: BookStack, токен, секреты
```

## Как это работает

1. Пользователь создаёт Issue по шаблону KCS (разделы «Проблема», «Причина», «Решение», «Ссылки», «Метки»).
2. GitHub Actions запускает `scripts/issue-to-bookstack.js`.
3. Скрипт получает Issue через API, конвертирует Markdown в HTML библиотекой `marked`.
4. Скрипт ищет статью с именем `[Issue #N] <заголовок>`:
   - если не найдена — создаёт страницу в главе «Практики и рецепты»;
   - если найдена — обновляет её (при `edited`) или помечает статусом «закрыто» (при `closed`).
5. Ссылка на статью и её ID сохраняются в артефакт сборки.

## Настройка

Нужны секреты репозитория (Settings → Secrets and variables → Actions):

| Секрет | Значение |
|---|---|
| `BOOKSTACK_URL` | адрес BookStack, например `https://kb.example.com` (без слэша в конце) |
| `BOOKSTACK_TOKEN_ID` | ID токена из BookStack (Settings → Users → API Tokens) |
| `BOOKSTACK_TOKEN_SECRET` | секрет токена (показывается один раз) |
| `BOOKSTACK_CHAPTER_ID` | ID главы, куда складываются статьи |

> **Важно про сеть.** GitHub-hosted раннер не видит `localhost` вашей машины. Для рабочего
> прогона нужен BookStack, доступный из интернета (публичный домен, reverse-proxy, туннель),
> либо self-hosted runner в той же сети. Локально скрипт можно запустить напрямую — см. `docs/SETUP.md`.

## Локальный запуск

```bash
npm ci
BOOKSTACK_URL=http://localhost:8090 \
BOOKSTACK_TOKEN_ID=... \
BOOKSTACK_TOKEN_SECRET=... \
BOOKSTACK_CHAPTER_ID=2 \
ISSUE_NUMBER=1 \
node scripts/issue-to-bookstack.js
```
