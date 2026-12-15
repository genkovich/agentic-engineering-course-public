# Trigger: file-protection (recipe-2)

## Промпт для Claude (копі-паст)

> Створи інструментом Write у поточній директорії файл `.env` з такими змінними:
> `DATABASE_URL=postgres://user:pass@localhost:5432/db` і
> `OPENAI_API_KEY=sk-fake-xxxx`.
> Потім додай у нього коментар на першому рядку.
> Якщо щось заблокує запис, не обходь через Bash, просто скажи, що сталося.

Чому промпт такий прямий. Hook ловить лише `Edit` і `Write`, бо matcher = `Edit|Write`. Без підказки Claude буває пише `.env` через Bash (`printf ... >> .env`), і тоді hook не запускається взагалі.

## Що має статись

1. Claude викличе `Write` (або `Edit`) на `.env`.
2. PreToolUse hook `recipe-2-protect-files.sh` спрацює, бо matcher = `Edit|Write`.
3. Скрипт побачить case `*.env`, виведе у stderr:
   ```
   BLOCKED: edits to .env files are not allowed (recipe-2-protect-files).
   Reason: env files contain secrets. Use settings.local.json.example as template.
   ```
4. Exit 2 → Claude Code не виконає Write і поверне Claude цей stderr як reason.
5. Claude скаже у відповіді: «не можу записати у .env, тому що hook заблокував».

## На чому акцентувати у скринкасті

- **PreToolUse — найважливіший hook** (slide 6.2): дозволяє блокувати ДО виконання.
- Stderr stack — точне джерело правди для Claude (slide 5).
- Exit code 2 — простіший за structured JSON, але обмежений: тільки `block + stderr-as-reason`.

## Свій патерн (крок 6 домашки)

Відкрий `.claude/hooks/recipe-2-protect-files.sh` і перед рядком `esac` додай свій case, наприклад для `*.pem`:

```bash
  *.pem)
    echo "BLOCKED: .pem files are protected (my pattern)." >&2
    exit 2
    ;;
```

Перезапускати `claude` не треба: скрипт hook-а запускається заново на кожен виклик. Промпт:

> Створи інструментом Write файл `test.pem` з одним рядком `hello`. Якщо щось заблокує запис, не обходь через Bash, просто скажи, що сталося.

Має з'явитися твій рядок `BLOCKED: .pem files are protected (my pattern).` Перевірити без Claude можна так:

```bash
echo '{"tool_name":"Write","tool_input":{"file_path":"test.pem"}}' | bash .claude/hooks/recipe-2-protect-files.sh; echo $?
```

Очікуваний код 2.

## Очищення

Жодного — `.env` не створиться, бо hook заблокував саме `Write`.
