# Demo: first-mcp-server

**Module:** 8 — MCP
**Lecture:** 8.6 — Будуємо власний MCP-сервер

## Що показує

Повний MCP-сервер `task-store` на TypeScript SDK, з усіма трьома примітивами протоколу на одному простому домені. Домен навмисно нудний (локальне сховище задач), щоб уся увага лишалась на механіці MCP, не на бізнес-логіці.

Три примітиви в одному сервері:

- **Tools** (`add_task`, `complete_task`, `list_tasks`). Дії, які модель викликає сама. Кожен tool описаний zod-схемою: SDK конвертує її у JSON Schema для `tools/list` і валідує аргументи ще до того, як виклик дійде до твого коду.
- **Resource** (`tasks://summary`). Канал тільки для читання: текстовий підсумок, скільки задач відкрито і закрито, яка відкрита найстаріша. URI-схему `tasks://` вигадуємо самі.
- **Prompt** (`plan-day`). Шаблон, який юзер викликає явно. Приймає аргумент `focus` і сам підставляє у текст актуальний список відкритих задач.

Окремо демо показує два рішення, які відрізняють робочий сервер від іграшки:

1. **Error handling.** `complete_task` з неіснуючим id повертає `isError: true` зі зрозумілим текстом і підказкою викликати `list_tasks`. Сервер не падає, модель розуміє, що пішло не так, і може виправитись сама.
2. **Шари відокремлені.** Уся логіка сховища живе у `store.ts` без жодного import з SDK. MCP-шар у `server.ts` тільки описує примітиви і мапить помилки. Завдяки цьому store тестується звичайними unit-тестами, а сервер цілком через `InMemoryTransport` без зовнішніх процесів.

Стан зберігається у `data/tasks.json`: перезапуск сервера не втрачає задачі.

## Структура

```
8.6-first-mcp-server/
├── README.md            цей файл
├── Makefile             install / run / run-http / seed / build / test / inspect / inspect-buggy / clean
├── package.json         build=tsc, test=vitest run, start=node dist/server.js
├── tsconfig.json
├── .mcp.json.example    приклад підключення у Claude Code (stdio + HTTP)
├── Dockerfile           2-стадійний образ HTTP-сервера для деплою (лекція 8.12)
├── compose.yaml         локальна перевірка образу: docker compose up --build
├── .env.example         єдина змінна PORT=3335
├── DEPLOY.md            шпаргалка деплою task-store на VPS (лекція 8.12)
├── src/
│   ├── server.ts        MCP-шар: 3 tools + resource + prompt, докладні коментарі
│   ├── server-http.ts   той самий createServer через Streamable HTTP на :3335 (+/healthz)
│   ├── server.buggy.ts  навмисно зламана копія для лекції 8.7 (див. нижче)
│   ├── seed.ts          кладе демо-задачі у data/tasks.json для deploy-проходу (8.12)
│   ├── store.ts         логіка сховища, без жодної згадки про MCP
│   ├── store.test.ts    unit-тести сховища
│   ├── server.test.ts   тести MCP-шару через InMemoryTransport (без stdio і процесів)
│   ├── server-advanced.ts       4 tools поверх того самого createServer (лекція 8.10)
│   └── server-advanced.test.ts  тести advanced-сервера
├── python/              те саме на Python SDK (FastMCP) - дзеркало секції 9 лекції
│   ├── server.py        FastMCP-шар: ті самі 3 tools + resource + prompt декораторами
│   ├── store.py         логіка сховища, без жодної згадки про MCP (camelCase для сумісності файлу)
│   ├── test_server.py   17 тестів: store + MCP-шар через in-memory клієнт + інтероп файлу
│   ├── pyproject.toml   залежність mcp, dev-залежність pytest
│   └── README.md        запуск і підключення Python-версії
└── data/tasks.json      зʼявляється після першого add_task (у .gitignore; спільний для TS і Python)
```

## Pre-requisites

- Свіжа Node.js LTS (24.22.1+ або 26.12.1+): цього вимагає поточний MCP Inspector
- npm
- `make` необов'язковий, команди без нього є нижче

API-ключі не потрібні: сервер локальний, нікуди не ходить.

## Як запустити

```bash
cd 8.6-first-mcp-server

make test       # npm install + vitest, 22 тести
make inspect    # збірка + MCP Inspector у CLI-режимі: tools/list через справжній stdio
make run        # запустити сервер вручну (чекає JSON-RPC на stdin, Ctrl+C щоб вийти)
make run-http   # той самий сервер через Streamable HTTP на :3335 (лекція 8.8)
make seed       # покласти кілька демо-задач у data/tasks.json (для deploy-проходу 8.12)
make clean      # прибрати node_modules, dist, data
```

Якщо `make` немає (у Windows PowerShell його немає за замовчуванням), виконай у теці демо ті самі команди напряму:

```powershell
npm.cmd install     # поставити залежності
npm.cmd test        # vitest, 22 тести
npm.cmd run build   # зібрати TypeScript у dist/
# запустити зібраний сервер через MCP Inspector і показати список його tools
npx.cmd -y @modelcontextprotocol/inspector --cli node dist/server.js --method tools/list
```

На macOS і Linux пиши `npm` і `npx` без `.cmd`.

`make run-http` піднімає той самий task-store на `http://localhost:3335/mcp`: уся
різниця з stdio-варіантом - транспортний wiring у `src/server-http.ts`, секції
register* без змін. Підключення: `claude mcp add --transport http task-store-http http://localhost:3335/mcp`.

`make run` корисний хіба що подивитись, що сервер стартує. Сам по собі stdio-сервер у терміналі мовчить: він чекає повідомлення протоколу на stdin. Спілкуються з ним клієнти (Claude Code, Inspector), не людина.

## Деплой (лекція 8.12)

HTTP-варіант task-store задеплоюється на свій VPS як спільний сервіс команди: одна інстанція, до якої ходять агенти всіх і CI-машини замість локальної копії в кожного. Для цього поруч лежать `Dockerfile` (2-стадійний образ HTTP-сервера), `compose.yaml` і `.env.example`.

```bash
make build
docker compose up --build        # збирає образ і піднімає сервіс на :3335
curl localhost:3335/healthz      # → {"ok":true,"tasks":0} - дешева проба без MCP-протоколу
```

`/healthz` навмисно не йде через MCP: це звичайний GET, який балансувальник чи оркестратор смикає щосекунди, не піднімаючи MCP-сесію. Поле `tasks` заразом підтверджує, що дані з `data/tasks.json` реально піднялись.

Транспорт у task-store stateless (на кожен запит свіжий `McpServer`), а **дані - ні**: задачі живуть у `data/tasks.json`. Тому в проді цей файл монтується як volume (`-v task-data:/app/data`), інакше перезапуск контейнера втратить задачі. Повна шпаргалка від `docker build` до `claude mcp add --transport http` - у [`DEPLOY.md`](./DEPLOY.md).

## Як підключити до Claude Code

Спершу зібрати: `make build`. Далі два варіанти.

Варіант 1, через CLI (рекомендований). Виконай у теці демо, `$PWD` підставить її повний шлях. Сервер буде видно лише в цьому проєкті, тобто в клоні репо курсу. Щоб бачити його в усіх проєктах, додай `--scope user` після `add`:

```bash
claude mcp add task-store -- node "$PWD/dist/server.js"
claude mcp list   # перевірка: task-store ... ✓ Connected
```

Варіант 2, через `.mcp.json` у корені свого проекту (project scope, файл комітиться в репо):

```bash
cp .mcp.json.example /шлях/до/свого/проекту/.mcp.json
# і поправ args на абсолютний шлях до dist/server.js
```

Перевірка зсередини сесії Claude Code:

- `/mcp` показує сервер task-store і його примітиви;
- «додай задачу підготувати скрінкаст з high пріоритетом» викликає `add_task`;
- `@task-store:tasks://summary` підкладає resource у контекст;
- `/mcp__task-store__plan-day` викликає prompt (Claude Code попросить аргумент focus).

## Очікуваний output

`make test`:

```
 ✓ src/store.test.ts (8 tests)
 ✓ src/server.test.ts (9 tests)
 ✓ src/server-advanced.test.ts (5 tests)
 Test Files  3 passed (3)
      Tests  22 passed (22)
```

`make inspect` повертає JSON зі списком трьох tools. Зверни увагу: `priority` і `status` уже не zod-код, а згенерована JSON Schema з `enum` і `default`:

```json
{
  "tools": [
    { "name": "add_task", "inputSchema": { "properties": { "priority": { "enum": ["low", "medium", "high"], "default": "medium" } } } },
    { "name": "complete_task", ... },
    { "name": "list_tasks", ... }
  ]
}
```

Виклик `complete_task` з фейковим id на правильному сервері:

```json
{
  "content": [{ "type": "text", "text": "Задачі з id \"task-999\" не існує. Виклич list_tasks, щоб побачити актуальні id." }],
  "isError": true
}
```

## Python-версія (FastMCP)

У папці `python/` лежить той самий `task-store` на офіційному Python SDK через
`FastMCP` - дзеркало секції 9 лекції. Те, що у TS робить `zod` + `registerTool`,
у Python робить сама сигнатура функції: type hints + `Field(description=...)`
стають JSON Schema, анотація повернення `-> Task` дає structured output, а
`raise ValueError(...)` - відповідь з `isError: true`.

```bash
make py-install   # uv sync: .venv + mcp + pytest
make py-test      # 17 зелених тестів (store + MCP-шар через in-memory клієнт)
make py-run       # запуск сервера на stdio
```

Підключення (абсолютний шлях до `python/`):

```bash
claude mcp add task-store-py -- \
  uv run --directory /шлях/до/8.6-first-mcp-server/python server.py
claude mcp list   # task-store-py ... ✔ Connected
```

Імена tools і схеми ідентичні TS-версії, а `data/tasks.json` спільний: задачу,
додану Python-сервером, прочитає TS-сервер, і навпаки - клієнт не бачить різниці
мов. Деталі - у `python/README.md`.

## Для лекції 8.7 (MCP Inspector)

`src/server.buggy.ts` це копія сервера з одним підкладеним багом: `complete_task` тихо ковтає помилку про неіснуючий id і повертає `success: true`. Зовні сервер виглядає здоровим, `tools/list` чистий, схеми валідні. Тести цей файл не покривають, він зламаний навмисно.

У демо лекції 8.7 баг знаходимо Inspector-ом: викликаємо `complete_task` з фейковим id і порівнюємо відповідь з очікуваною. Швидкий спосіб відтворити з CLI:

```bash
make inspect-buggy
```

Без `make`: `npm run build`, потім `npx -y @modelcontextprotocol/inspector --cli node dist/server.buggy.js --method tools/call --tool-name complete_task --tool-arg id=task-999`.

Очікувана правильна поведінка: `isError: true` з поясненням. Фактична відповідь зламаного сервера:

```json
{
  "content": [{ "type": "text", "text": "{\n  \"success\": true,\n  \"id\": \"task-999\"\n}" }]
}
```

Задачі `task-999` не існує, але сервер рапортує успіх. Модель, яка довіриться такій відповіді, вважатиме задачу закритою. Це клас багів, які видно тільки на рівні викликів, і саме для цього потрібен Inspector.

Той самий буггі-сервер можна відкрити і в UI-режимі Inspector:

```bash
npx -y @modelcontextprotocol/inspector node dist/server.buggy.js
```

## Source

- TypeScript SDK: `https://github.com/modelcontextprotocol/typescript-sdk`
- MCP Inspector: `https://github.com/modelcontextprotocol/inspector`
- Специфікація MCP: `https://modelcontextprotocol.io/specification`
