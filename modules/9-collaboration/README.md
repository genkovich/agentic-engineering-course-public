# Module 9 - Collaboration

Тема модуля: як код виходить за межі однієї сесії у командну роботу. Паралельна робота
через worktree, merge і cleanup, pull request, code review локально і на платформі, реліз
і документація.

| Lecture | Тема | Demo |
|---|---|---|
| 9.1 | Git workflow з Claude: trunk-based і охайні коміти | окремого кіта в цій теці немає |
| 9.2 | Git Worktrees: паралельна робота агентів | [9.2-git-worktrees](./9.2-git-worktrees) |
| 9.3 | Worktree merging та cleanup | [9.3-worktree-merge-cleanup](./9.3-worktree-merge-cleanup) |
| 9.4 | Pull Requests: створення та автоматизація | [9.4-pull-requests](./9.4-pull-requests) |
| 9.5 | Code Review з Claude: локальне рев'ю в сесії | [9.5-code-review](./9.5-code-review) |
| 9.6 | @Claude на платформі: PR, рев'ю та інтеграція | [9.6-github-platform](./9.6-github-platform) |
| 9.7 | Реліз і документація з Claude | [9.7-release-docs](./9.7-release-docs) |
| 9.2-9.6 | Готові файли для власного репозиторію (`CLAUDE.md`, `AGENTS.md`, дозволи, хуки, шаблон PR) | [templates](./templates) |

## Що потрібно

Для всіх кітів: `git`, Python 3.10+ (лише stdlib) і Claude Code для живих сесій.
`ANTHROPIC_API_KEY` для збірки пісочниць не потрібен.

| Кіт | Додатково |
|---|---|
| 9.2 | `tmux` (лише для скринкаста з detach/attach) |
| 9.3 | `jq` (safety-hook читає payload через `jq`) |
| 9.4 | [`gh`](https://cli.github.com/) з `gh auth login` (SSH): кіт сам створить публічний репо `pr-demo-9-4` для справжніх PR. Без логіну збирається повністю локально |
| 9.5 | `codex` CLI (лише для кроку з Codex-плагіном) |
| 9.6 | живий GitHub-репозиторій зі встановленими застосунками (Claude GitHub App, за бажанням Codex, Copilot, CodeRabbit). Локальної пісочниці немає |
| 9.7 | локальний прогін без GitHub; для запису через `record-setup.sh` потрібні `gh` і `ANTHROPIC_API_KEY` |
| templates | `jq` для хуків |

## Як запускати

Кіти 9.2-9.5 будують одноразову пісочницю в теці `sandbox/` (git-ignored):

```bash
cd modules/9-collaboration/9.2-git-worktrees
make sandbox     # зібрати чистий стартовий стан
make reset       # перебудувати з нуля
make clean       # прибрати пісочницю
```

Цілі `make` у 9.2 і 9.5 працюють і з теки пісочниці: `cd sandbox && make -f ../Makefile test`.

Кіт 9.4 із залогіненим `gh` при першому `make sandbox` створює на твоєму GitHub публічний
репо `pr-demo-9-4` і далі пушить туди (force-push у `main`, тож репо лише під демо). Без
`gh auth login` кіт збирається локально. Інший репо: `GH_DEMO_REPO=owner/repo make sandbox`.

Кіт 9.6 це набір шаблонів конфігів, які кладеш у власний репозиторій. Кіт 9.7 копіюєш в
окрему теку і запускаєш `./seed-history.sh`. Деталі в README кожного кіта.

## Convention

Слаги: `N-topic` (`9-collaboration`) + `N.M-subtopic` (`9.4-pull-requests`), як в інших
модулях. Кіт має `README.md` і самодостатній harness. `modules/README.md` (корінь) тримає
загальну мапу Module → Artifacts.
