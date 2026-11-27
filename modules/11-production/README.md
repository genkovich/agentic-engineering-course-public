# Module 11 - Production

Тема модуля: агент у production. Безпека issue-worker-а, deploy `course-project` на власну
VPS, метрики й логи після deploy, AI-черговий і впровадження Claude Code в команді.

Назви тек тут зберігають стару нумерацію, тому номер теки не завжди збігається з номером
уроку в LMS. Орієнтуйся на цю таблицю.

## Мапа «кіт → урок»

| Кіт (тека) | Урок у LMS | Тема |
|---|---|---|
| [11.1-security-redteam](./11.1-security-redteam) | 11.1 | Безпека агента в проді: issue-worker, шкідливий issue, перевірка до запуску моделі |
| [11.2-vps-deploy](./11.2-vps-deploy) | 11.2 | Від порожньої VPS до deploy `course-project` через self-hosted runner |
| [11.3-observability-agent](./11.3-observability-agent) | 11.3 | Після деплою: метрики, логи й AI-черговий |
| [11.6-team-adoption](./11.6-team-adoption) | 11.4 | Claude Code в команді: від пілота до стандарту |
| [11.2-agent-on-duty](./11.2-agent-on-duty) | окремого уроку немає | Розширений маршрут після 11.2: Prometheus, Grafana OSS, Loki, Alertmanager і watcher |
| [11.4-first-page](./11.4-first-page), [11.5-figma-pencil](./11.5-figma-pencil) | 5.8-5.10 | Дизайн-уроки. Вони переїхали в модуль 5, теки лишились тут |

## Дві теки 11.2

- `11.2-vps-deploy` це кіт уроку 11.2. З нього починай.
- `11.2-agent-on-duty` до уроку 11.2 не належить. Це додатковий матеріал поверх готового
  deploy (у README кіту він названий «11.2.1»): повний стек моніторингу з Loki й
  Alertmanager. Той самий шлях коротшим маршрутом проходить урок 11.3 з кітом
  `11.3-observability-agent`. Для проходження курсу досить 11.3.

## Що потрібно свого

Кіти 11.1 і 11.2-agent-on-duty працюють із твоїм власним репозиторієм на GitHub. Дефолтного
репозиторію в них немає: змінну `COURSE_REPO=логін/репо` задаєш сам, кроки підготовки є в
README кіту 11.1. У кіті 11.6 так само треба замінити заглушку marketplace на свій
репозиторій.

## Convention

Слаги - `N-topic` (`11-production`) + `N.M-subtopic` (`11.1-security-redteam`), як в інших
модулях. `modules/README.md` (корінь) - загальна Module → Artifacts мапа.
