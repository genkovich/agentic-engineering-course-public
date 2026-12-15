# Demo 10.4 — Agent Teams. Будує пісочницю: той самий монореп, що в 10.1
# (5 seed-комітів), плюс 6-й team-prep коміт — стабільний reports-тест,
# командний етикет у CLAUDE.md, env-флаг CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS
# і хуки task-gate.sh / task-log.sh у .claude/. ANTHROPIC_API_KEY для бази не
# потрібен: живий прогін ведеться інтерактивно в Claude Code.

.PHONY: sandbox reset clean test gate-test cost snap messages

# Побудувати чисту пісочницю (seed-історія 10.1 + team-prep коміт).
sandbox:
	bash setup.sh

# Перебудувати чисто між дублями.
reset: clean sandbox

# Прибрати sandbox/.
clean:
	rm -rf sandbox

# Увесь сьют у пісочниці. На відміну від 10.1 тут ВСІ пакети зелені:
# flaky-тест reports замінено детермінованим, щоб TaskCompleted-гейт не мигав.
test:
	cd sandbox && node --test

# Ізольована перевірка обох гілок task-gate.sh, ДО будь-яких агентів:
#   гілка 1 — тести зелені            → очікуємо exit 0 і рядок verdict:"passed";
#   гілка 2 — підкинутий червоний тест → очікуємо exit 2, stderr-фідбек і verdict:"blocked".
# Червоний тест — тимчасовий untracked-файл, після перевірки прибирається.
# Вердикти пишуться в тимчасовий лог (TEAM_EVENTS_LOG), а не в
# sandbox/.claude/logs/team-events.jsonl: там мають лежати лише події живого прогону.
GATE_PAYLOAD = {"task_id":"gate-test","task_subject":"gate-test: перевірка гейта"}
gate-test:
	@test -d sandbox || { echo "спершу: make sandbox"; exit 1; }
	@log="$$(mktemp)"; \
	echo "→ гілка 1: тести зелені, очікуємо exit 0 і verdict:passed"; \
	if ! (cd sandbox && printf '%s' '$(GATE_PAYLOAD)' | TEAM_EVENTS_LOG="$$log" bash .claude/hooks/task-gate.sh); then \
		echo "   FAIL: гейт не пропустив зелені тести"; rm -f "$$log"; exit 1; fi; \
	if ! grep -q '"verdict":"passed"' "$$log"; then \
		echo "   FAIL: рядка verdict:passed у лозі немає"; rm -f "$$log"; exit 1; fi; \
	echo "   OK: гейт пропустив (exit 0), у лозі verdict:passed"; \
	echo "→ гілка 2: ламаємо тест billing, очікуємо exit 2 + stderr-фідбек + verdict:blocked"; \
	printf '%s\n' \
		'const test = require("node:test");' \
		'const assert = require("node:assert");' \
		'test("BREAK: навмисно червоний тест для gate-test", () => {' \
		'  assert.fail("зламано gate-test-ом");' \
		'});' > sandbox/packages/billing/__tests__/break.gate.test.js; \
	rc=0; err="$$(cd sandbox && printf '%s' '$(GATE_PAYLOAD)' | TEAM_EVENTS_LOG="$$log" bash .claude/hooks/task-gate.sh 2>&1 >/dev/null)" || rc=$$?; \
	rm -f sandbox/packages/billing/__tests__/break.gate.test.js; \
	echo "   stderr: $$err"; \
	blocked="$$(grep '"verdict":"blocked"' "$$log")"; rm -f "$$log"; \
	if [ "$$rc" -ne 2 ]; then echo "   FAIL: очікували exit 2, отримали rc=$$rc"; exit 1; fi; \
	echo "$$err" | grep -q "Тести червоні" || { echo "   FAIL: очікуваного stderr-фідбеку немає"; exit 1; }; \
	echo "$$blocked" | grep -q '"task_subject":"gate-test: перевірка гейта"' \
		|| { echo "   FAIL: рядка verdict:blocked з task_subject у лозі немає"; exit 1; }; \
	echo "   лог: $$blocked"; \
	echo "   OK: гейт завернув (exit 2, stderr-фідбек на місці, у лозі verdict:blocked)"

# Ціна координації: відповіді моделі, виклики інструментів, output tokens і cache read
# окремо для ліда і кожного тіммейта чи субагента. За замовчуванням — остання сесія
# пісочниці. Свій проєкт: make cost DIR=/шлях/до/проєкту; конкретна сесія: SESSION=<id>;
# список сесій проєкту з часом і першим промптом: make cost LIST=1.
DIR ?= $(CURDIR)/sandbox
SESSION ?=
cost:
	@node scripts/team-cost.mjs --dir "$(DIR)" $(if $(SESSION),--session "$(SESSION)") $(if $(LIST),--list)

# Знімок списку задач команди під час прогону: копіює найсвіжіший каталог
# ~/.claude/tasks/<команда>/ з усім, що в ньому є (N.json, .lock, .highwatermark), у snapshots/<час>-<команда>/
# і друкує ls -a та cat кожного N.json. Знімки лежать поза sandbox/, make reset їх не стирає.
# Конкретний каталог: make snap TEAM=session-XXXXXXXX.
snap:
	@bash scripts/snap.sh

# Усі виклики SendMessage сесії: час, OK/FAIL (success з результату), хто → кому, тема.
# Службові (shutdown_*, plan_approval_*) йдуть з міткою [тип] і в лічильник прямих листів не входять.
# За замовчуванням остання сесія пісочниці; SESSION=<id>, DIR=<проєкт>, FULL=1 — з текстом.
messages:
	@node scripts/team-messages.mjs --dir "$(DIR)" $(if $(SESSION),--session "$(SESSION)") $(if $(FULL),--full)
