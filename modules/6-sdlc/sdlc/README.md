# SDLC toolkit

SDLC-пайплайн для Claude Code: скіли, агенти й документи-артефакти. Супроводжує Module 6 курсу "Agentic Engineering з Claude" і далі модулі, де фіча доходить до коду, рев'ю і релізу.

Сам плагін живе в окремому репозиторії [github.com/genkovich/sdlc](https://github.com/genkovich/sdlc). Копії плагіна тут більше немає: вона відставала від уроків. У цій теці лишились приклади артефактів і шаблони.

## Як поставити плагін

У Claude Code:

```
/plugin marketplace add genkovich/sdlc
/plugin install sdlc@sdlc
```

Перевір через `/plugin`: у списку має бути `sdlc`. Команди плагіна мають вигляд `/sdlc:<skill>`, наприклад `/sdlc:interview <slug>`.

Оновити до свіжої версії: `/plugin marketplace update sdlc`.

## Що тут лежить

| Каталог | Що це |
|---|---|
| `00-overview/` | Definition of Ready / Done, мапа фаз, MVP-vs-Full матриця, rollout plan, метрики процесу |
| `document-templates/` | Шаблони для cross-feature, ручної і legacy роботи (SPEC, CONTEXT-MAP, arc42, ADR, migration plan, rollback, review checklist, task breakdown) |
| `examples/course-lesson-mvp/` | Наскрізний приклад: CONTEXT.md, idea-brief.md, PRD.md, sad.md, ADR, data-model.md, staged `migrations/`, OpenAPI, `tasks/` з `tasks.json`, `_review/`, CHANGELOG |
| `examples/goals-tracking/` | Приклад arc42 для модуля з OKR-логікою |
| `examples/rate-limiting/` | Приклад артефактів для cross-cutting фічі |

Артефакти в `examples/` синтетичні, справжні робочі артефакти сюди не потрапляють.

## Мапа Module 6 → скіли

Скіли лежать у [genkovich/sdlc/plugin/skills](https://github.com/genkovich/sdlc/tree/main/plugin/skills), повний опис кожного в [README плагіна](https://github.com/genkovich/sdlc/blob/main/plugin/README.md).

| Лекція | Тема | Skills і матеріали |
|---|---|---|
| 6.1 | SDLC через артефакти | `00-overview/`, `examples/course-lesson-mvp/`, `map-architecture` |
| 6.2 | Gate 1: словник домену та idea-brief | `fix-term`, `interview`, `classify-size` |
| 6.3 | PRD | `write-prd` |
| 6.4 | Architecture (SAD + ADR + C4) | `architecture-design`, `decide-adr`, `document-templates/arc42.md` |
| 6.5 | Sequence diagrams + data model | `complete-sequence-diagrams`, `generate-data-model` |
| 6.6 | API contracts (OpenAPI) | `api-forge` |
| 6.7 | Tasks | `break-tasks`, `plan-tests`, `examples/course-lesson-mvp/tasks/` |

## Без плагіна, руками

Шаблони артефактів лежать у теках скілів у [genkovich/sdlc](https://github.com/genkovich/sdlc/tree/main/plugin/skills), наприклад `write-prd/templates/PRD-template.md`. Кожен `SKILL.md` описує кроки протоколу, їх можна пройти руками.
