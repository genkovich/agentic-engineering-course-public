# team-marketplace, демо до уроку 5.6

Тут лежать файли, які ми розбираємо на уроці. Цю теку не треба запускати, і форкати заради неї весь репо курсу теж не треба.

## Для домашки

Склонуй https://github.com/genkovich/team-marketplace-demo, створи свій порожній репо на GitHub і запуш туди. Workflow запуститься сам.

**Чому не звідси:** GitHub Actions бачить workflow лише в `.github/workflows/` у корені репозиторію, а тут він лежав би в підтеці.

## Що тут лежить

- `.claude-plugin/marketplace.json`: маніфест, тобто файл зі списком трьох плагінів marketplace
- `plugins/`: deploy-checklist, pr-review-rules, security-scan
- `SECURITY.md` і `CHANGELOG.md`: приклади супровідних файлів

CI-workflow і release-пайплайн лежать тільки в team-marketplace-demo (release-пайплайн для домашки не потрібен).
