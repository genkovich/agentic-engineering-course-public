# Module 6 - SDLC через артефакти

Як проєктувати фічу з агентом без втрати контексту: інформація живе у файлах-артефактах (CONTEXT, idea-brief, PRD, sad, data-model, OpenAPI, tasks/), а Claude Code skills проводять тебе по фазах від ідеї до атомарних задач.

## Лекції модуля

- 6.1 SDLC через артефакти: мапа фаз і гейтів, чому артефакти живуть у файлах
- 6.2 Gate 1: словник домену → idea-brief (`fix-term`, `interview`, `classify-size`)
- 6.3 PRD (`write-prd`)
- 6.4 Architecture Design (`architecture-design`, arc42 + ADR + C4 L1/L2)
- 6.5 Sequence diagrams + data model (`complete-sequence-diagrams`, `generate-data-model`)
- 6.6 API contracts (`api-forge`, drift check)
- 6.7 Tasks (`break-tasks`, `plan-tests`)
- 6.8 Git workflow: [6.8-git-workflow/](6.8-git-workflow/)

## Плагін sdlc

Плагін живе в окремому репозиторії [github.com/genkovich/sdlc](https://github.com/genkovich/sdlc). Постав його в Claude Code:

```
/plugin marketplace add genkovich/sdlc
/plugin install sdlc@sdlc
```

Далі в Claude Code: `/sdlc:interview <slug>`.

## Що лежить у модулі

| Тека | Що показує |
|---|---|
| [sdlc/](sdlc/) | Приклади артефактів, DoR / DoD і шаблони документів. Мапа лекцій до скілів у [sdlc/README.md](sdlc/README.md) |
| [sdlc/examples/course-lesson-mvp/](sdlc/examples/course-lesson-mvp/) | Наскрізний приклад: усі артефакти однієї фічі від idea-brief до tasks/ |
| [6.8-git-workflow/](6.8-git-workflow/) | GitHub Flow, коміти, bisect, відкат, секрет-guard |

## Pre-requisites

- Claude Code локально (див. Module 3)
- `git`
- Свій робочий репо для домашки (можна один зі starter-проєктів Module 3)

## ДЗ модуля

Кожна лекція має простий і складний рівень. Простий: взяти готовий скіл плагіна і запустити. Складний: переробити під свій pet-проєкт або фічу. Деталі в LMS-уроках відповідної лекції.
