#!/bin/bash
# task-gate.sh — ворота якості для TaskCompleted: тести червоні → exit 2 + фідбек у stderr.
# Кожен вердикт дописується рядком у .claude/logs/team-events.jsonl:
#   {"hook_event":"TaskCompleted.gate","verdict":"blocked"|"passed","ts":...,"task_id":...,"task_subject":...}
# Рядок task-log.sh однаковий для вдалого і завернутого закриття, тож доказ відмови —
# саме рядок з "verdict":"blocked". TEAM_EVENTS_LOG перевизначає шлях логу (gate-test).
PAYLOAD=""
[ -t 0 ] || PAYLOAD="$(cat)"

log_verdict() {
  local log="${TEAM_EVENTS_LOG:-.claude/logs/team-events.jsonl}"
  mkdir -p "$(dirname "$log")" 2>/dev/null
  PAYLOAD="$PAYLOAD" VERDICT="$1" node -e '
    let p = {};
    try { p = JSON.parse(process.env.PAYLOAD || "{}") || {}; } catch {}
    process.stdout.write(JSON.stringify({
      hook_event: "TaskCompleted.gate",
      verdict: process.env.VERDICT,
      ts: new Date().toISOString(),
      task_id: p.task_id ?? null,
      task_subject: p.task_subject ?? null,
      agent: p.agent_type ?? null,
    }) + "\n");
  ' </dev/null >> "$log" 2>/dev/null || true
}

if node --test </dev/null >/dev/null 2>&1; then
  log_verdict passed
  exit 0
fi
log_verdict blocked
echo "Тести червоні. Задача не закривається, поки node --test не позеленіє." >&2
exit 2
