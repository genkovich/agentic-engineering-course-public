# handler-types

Приклад до slide 3: як виглядає кожен із п'яти типів handler (`command`, `http`, `mcp_tool`, `prompt`, `agent`) у конфігу.

Файл `handler-types.example.json` Claude Code не читає: він лежить поза `.claude/` і не зветься `settings.json`. Робочий конфіг кіта (`.claude/settings.json`) використовує лише `command`, тому сесія в кіті не викликає моделей зайвий раз і нічого не шле назовні.

Щоб спробувати тип, скопіюй потрібний блок у `.claude/settings.local.json` (він у `.gitignore`) і перезапусти `claude`. Що варто знати перед тим:

- `if` працює лише на tool-подіях (`PreToolUse`, `PostToolUse` тощо). На `Stop` чи `SubagentStop` hook з `if` не запускається взагалі.
- `http` шле JSON події з даними сесії POST-запитом. Став URL лише сервера, який контролюєш сам. У прикладі це mock receiver кіта: `make analytics` у сусідньому терміналі.
- `mcp_tool` потребує підключеного MCP-сервера. `my_server` і `security_scan` у прикладі умовні.
- `prompt` і `agent` на `Stop` можуть щоразу відповідати `ok: false`, і тоді Claude не закінчить хід. `agent` документація позначає як експериментальний; він має Read, Grep і Glob і робить до 50 turns.

Джерело: https://code.claude.com/docs/en/hooks (звірено 15.12.2026).
