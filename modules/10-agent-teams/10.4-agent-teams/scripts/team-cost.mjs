#!/usr/bin/env node
// team-cost.mjs — ціна координації з транскриптів Claude Code, без залежностей.
//
// Рахує для однієї сесії: відповіді моделі, виклики інструментів (окремо SendMessage
// і Task*), output tokens, cache read і cache write — для ліда і для кожного тіммейта чи субагента.
// Ту саму задачу проганяєш двічі (командою і субагентами) і порівнюєш два звіти.
// Це порівняння конкретної задачі, а не універсальний коефіцієнт.
//
// Де лежать транскрипти (звірено на Claude Code v2.1.346, in-process тіммейти):
//   ~/.claude/projects/<slug>/<session>.jsonl                  — лід
//   ~/.claude/projects/<slug>/<session>/subagents/agent-*.jsonl — тіммейти і субагенти
//   ~/.claude/projects/<slug>/<session>/subagents/agent-*.meta.json — name, taskKind
// <slug> — абсолютний шлях проєкту, де кожен символ, крім латиниці й цифр, замінено на "-".
// Одна відповідь моделі пишеться кількома рядками (по рядку на блок) з тим самим
// message.id, тож відповіді рахуються за унікальними id. Split-pane тіммейти (tmux,
// iTerm2) — окремі процеси; якщо їхніх транскриптів немає в subagents/, передай файли
// явно: node scripts/team-cost.mjs шлях/до/a.jsonl шлях/до/b.jsonl
//
// Використання:
//   node scripts/team-cost.mjs [--dir <проєкт>] [--session <id>] [--json] [файли.jsonl ...]
//   make cost [DIR=<проєкт>] [SESSION=<id>]

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const opt = { dir: process.cwd(), session: null, json: false, list: false, files: [] };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--dir") opt.dir = args[++i];
  else if (a === "--session") opt.session = args[++i];
  else if (a === "--json") opt.json = true;
  else if (a === "--list") opt.list = true;
  else if (a === "-h" || a === "--help") {
    console.log("node scripts/team-cost.mjs [--dir <проєкт>] [--session <id>] [--json] [--list] [файли.jsonl ...]");
    process.exit(0);
  } else opt.files.push(a);
}

const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
const projectsDir = path.join(configDir, "projects");
const slug = (p) => p.replace(/[^a-zA-Z0-9]/g, "-");

function fail(msg) {
  console.error(`team-cost: ${msg}`);
  process.exit(1);
}

function findProjectDir(dir) {
  const candidates = [];
  try { candidates.push(slug(fs.realpathSync(dir))); } catch {}
  candidates.push(slug(path.resolve(dir)));
  for (const c of candidates) {
    const p = path.join(projectsDir, c);
    if (fs.existsSync(p)) return p;
  }
  fail(`не знайшов транскриптів для ${dir}\n  шукав: ${candidates.map((c) => path.join(projectsDir, c)).join("\n         ")}\n  спершу запусти claude у цій теці або передай --dir`);
}

function pickSession(projectDir, wanted) {
  const sessions = fs.readdirSync(projectDir)
    .filter((f) => f.endsWith(".jsonl"))
    .map((f) => ({ id: f.slice(0, -6), mtime: fs.statSync(path.join(projectDir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  if (!sessions.length) fail(`у ${projectDir} немає жодної сесії`);
  if (!wanted) return sessions[0].id;
  const hit = sessions.filter((s) => s.id.startsWith(wanted));
  if (hit.length !== 1) fail(`сесія "${wanted}": знайдено ${hit.length}; є: ${sessions.slice(0, 5).map((s) => s.id).join(", ")}`);
  return hit[0].id;
}

function readMeta(file) {
  const metaFile = file.replace(/\.jsonl$/, ".meta.json");
  try { return JSON.parse(fs.readFileSync(metaFile, "utf8")); } catch { return {}; }
}

function measure(file) {
  const usage = new Map();
  const toolIds = new Set();
  const tools = { total: 0, SendMessage: 0, Task: 0 };
  const models = new Set();
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    let row;
    try { row = JSON.parse(line); } catch { continue; }
    if (row.type !== "assistant" || !row.message) continue;
    const m = row.message;
    if (m.model && m.model !== "<synthetic>") models.add(m.model);
    if (m.id && m.usage && m.model !== "<synthetic>") usage.set(m.id, m.usage);
    for (const block of Array.isArray(m.content) ? m.content : []) {
      if (block?.type !== "tool_use") continue;
      const key = block.id || `${m.id}:${toolIds.size}`;
      if (toolIds.has(key)) continue;
      toolIds.add(key);
      tools.total++;
      if (block.name === "SendMessage") tools.SendMessage++;
      if (/^Task(Create|Update|List|Get)$/.test(block.name)) tools.Task++;
    }
  }
  const sum = (k) => [...usage.values()].reduce((s, u) => s + (u[k] || 0), 0);
  return {
    responses: usage.size,
    toolCalls: tools.total,
    sendMessage: tools.SendMessage,
    taskTools: tools.Task,
    outputTokens: sum("output_tokens"),
    cacheRead: sum("cache_read_input_tokens"),
    cacheWrite: sum("cache_creation_input_tokens"),
    inputTokens: sum("input_tokens"),
    models: [...models],
  };
}

function firstPrompt(file) {
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    let row;
    try { row = JSON.parse(line); } catch { continue; }
    if (row.type !== "user" || !row.message) continue;
    const c = row.message.content;
    const text = typeof c === "string" ? c : Array.isArray(c) ? c.filter((b) => b.type === "text").map((b) => b.text).join(" ") : "";
    if (text.trim() && !text.startsWith("<")) return text.replace(/\s+/g, " ").slice(0, 70);
  }
  return "";
}

// Час старту сесії (перший timestamp у транскрипті) у локальному часовому поясі, як у make messages.
function startedAt(file, fallbackMs) {
  let ts = null;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    let row;
    try { row = JSON.parse(line); } catch { continue; }
    if (row.timestamp) { ts = row.timestamp; break; }
  }
  const d = new Date(ts || fallbackMs);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

if (opt.list) {
  const projectDir = findProjectDir(opt.dir);
  const sessions = fs.readdirSync(projectDir).filter((f) => f.endsWith(".jsonl"))
    .map((f) => ({ id: f.slice(0, -6), mtime: fs.statSync(path.join(projectDir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  console.log(projectDir + "\n");
  for (const s of sessions) {
    const subDir = path.join(projectDir, s.id, "subagents");
    const n = fs.existsSync(subDir) ? fs.readdirSync(subDir).filter((f) => f.endsWith(".jsonl")).length : 0;
    const when = startedAt(path.join(projectDir, s.id + ".jsonl"), s.mtime);
    console.log(`${s.id}  ${when}  агентів: ${n}  «${firstPrompt(path.join(projectDir, s.id + ".jsonl"))}»`);
  }
  console.log("\nПорахувати конкретну: make cost SESSION=<перші символи id> (DIR=... для свого проєкту).");
  process.exit(0);
}

let rows = [];
let header;
if (opt.files.length) {
  header = { source: "файли з командного рядка" };
  rows = opt.files.map((f, i) => {
    const meta = readMeta(f);
    return { role: i === 0 ? "лід" : kindOf(meta), name: meta.name || path.basename(f, ".jsonl"), ...measure(f) };
  });
} else {
  const projectDir = findProjectDir(opt.dir);
  const session = pickSession(projectDir, opt.session);
  header = { project: projectDir, session };
  rows.push({ role: "лід", name: "lead", ...measure(path.join(projectDir, `${session}.jsonl`)) });
  const subDir = path.join(projectDir, session, "subagents");
  if (fs.existsSync(subDir)) {
    for (const f of fs.readdirSync(subDir).filter((f) => f.endsWith(".jsonl")).sort()) {
      const full = path.join(subDir, f);
      const meta = readMeta(full);
      rows.push({ role: kindOf(meta), name: meta.name || f.replace(/^agent-|\.jsonl$/g, ""), ...measure(full) });
    }
  }
}

function kindOf(meta) {
  if (meta.taskKind === "in_process_teammate" || meta.teamName) return "тіммейт";
  return "субагент";
}

const cols = ["responses", "toolCalls", "sendMessage", "taskTools", "outputTokens", "cacheRead", "cacheWrite"];
const total = (list) => Object.fromEntries(cols.map((c) => [c, list.reduce((s, r) => s + r[c], 0)]));
const lead = rows.filter((r) => r.role === "лід");
const workers = rows.filter((r) => r.role !== "лід");
const summary = { lead: total(lead), workers: total(workers), all: total(rows) };

if (opt.json) {
  console.log(JSON.stringify({ ...header, rows, summary }, null, 2));
  process.exit(0);
}

const fmt = (n) => n.toLocaleString("uk-UA");
const titles = ["хто", "роль", "відповіді", "інструменти", "SendMessage", "Task*", "output tok", "cache read", "cache write"];
const line = (r, name, role) => [name, role, ...cols.map((c) => fmt(r[c]))];
const table = [
  ...rows.map((r) => line(r, r.name, r.role)),
  line(summary.lead, "Σ лід", ""),
  line(summary.workers, `Σ ${workers.length} виконавців`, ""),
  line(summary.all, "Σ усього", ""),
];
const width = titles.map((t, i) => Math.max(t.length, ...table.map((r) => String(r[i]).length)));
const print = (r) => console.log(r.map((c, i) => (i < 2 ? String(c).padEnd(width[i]) : String(c).padStart(width[i]))).join("  "));

console.log(header.session ? `сесія ${header.session}\n${header.project}` : header.source);
const models = [...new Set(rows.flatMap((r) => r.models))];
if (models.length) console.log(`моделі: ${models.join(", ")}`);
console.log("");
print(titles);
print(width.map((w) => "-".repeat(w)));
table.forEach((r, i) => {
  if (i === rows.length) print(width.map((w) => "-".repeat(w)));
  print(r);
});
console.log("\nПорівнюй з тією ж задачею, виконаною субагентами (make cost SESSION=<id тієї сесії>).");
console.log("Це ціна однієї задачі, а не коефіцієнт для всіх.");
