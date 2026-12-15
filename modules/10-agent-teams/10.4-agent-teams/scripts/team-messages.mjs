#!/usr/bin/env node
// team-messages.mjs — усі виклики SendMessage однієї сесії команди: хто, кому, тема,
// чи дійшло (success з результату інструмента). Без залежностей.
//
// Читає ті самі транскрипти, що й team-cost.mjs (звірено на Claude Code v2.1.346):
//   ~/.claude/projects/<slug>/<session>.jsonl                   — лід
//   ~/.claude/projects/<slug>/<session>/subagents/agent-*.jsonl  — тіммейти
// Результат SendMessage лежить у tool_result як JSON:
//   {"success":true,"message":"Message sent to <адресат>'s inbox",...}
// Один виклик пишеться в транскрипт кількома рядками, тому рахуємо за tool_use.id.
//
//   node scripts/team-messages.mjs [--dir <проєкт>] [--session <id>] [--full]
//   make messages [DIR=<проєкт>] [SESSION=<id>]

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const opt = { dir: process.cwd(), session: null, full: false };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--dir") opt.dir = args[++i];
  else if (a === "--session") opt.session = args[++i];
  else if (a === "--full") opt.full = true;
  else if (a === "-h" || a === "--help") {
    console.log("node scripts/team-messages.mjs [--dir <проєкт>] [--session <id>] [--full]");
    process.exit(0);
  }
}

const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude");
const projectsDir = path.join(configDir, "projects");
const slug = (p) => p.replace(/[^a-zA-Z0-9]/g, "-");
const fail = (msg) => { console.error(`team-messages: ${msg}`); process.exit(1); };

function findProjectDir(dir) {
  const candidates = [];
  try { candidates.push(slug(fs.realpathSync(dir))); } catch {}
  candidates.push(slug(path.resolve(dir)));
  for (const c of candidates) {
    const p = path.join(projectsDir, c);
    if (fs.existsSync(p)) return p;
  }
  fail(`не знайшов транскриптів для ${dir}; спершу запусти claude у цій теці або передай DIR=`);
}

function pickSession(projectDir, wanted) {
  const sessions = fs.readdirSync(projectDir)
    .filter((f) => f.endsWith(".jsonl"))
    .map((f) => ({ id: f.slice(0, -6), mtime: fs.statSync(path.join(projectDir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  if (!sessions.length) fail(`у ${projectDir} немає жодної сесії`);
  if (!wanted) return sessions[0].id;
  const hit = sessions.filter((s) => s.id.startsWith(wanted));
  if (hit.length !== 1) fail(`сесія "${wanted}": знайдено ${hit.length}`);
  return hit[0].id;
}

function nameOf(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file.replace(/\.jsonl$/, ".meta.json"), "utf8")).name || fallback; }
  catch { return fallback; }
}

function scan(file, who) {
  const calls = new Map();
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    let row;
    try { row = JSON.parse(line); } catch { continue; }
    if (row.type !== "assistant" && row.type !== "user") continue; // api-request-* рядки дублюють запит
    const content = row.message?.content;
    if (!Array.isArray(content)) continue;
    for (const b of content) {
      if (b?.type === "tool_use" && b.name === "SendMessage" && !calls.has(b.id)) {
        calls.set(b.id, { ts: row.timestamp || "", from: who, to: b.input?.to ?? "?", summary: b.input?.summary ?? "", message: b.input?.message ?? "", result: null });
      }
      if (b?.type === "tool_result" && calls.has(b.tool_use_id) && !calls.get(b.tool_use_id).result) {
        const text = Array.isArray(b.content) ? b.content.map((c) => c.text || "").join("") : String(b.content ?? "");
        let parsed = null;
        try { parsed = JSON.parse(text); } catch {}
        const call = calls.get(b.tool_use_id);
        call.result = parsed ?? { success: null, message: text.slice(0, 200) };
        if (!call.ts && row.timestamp) call.ts = row.timestamp;
      }
    }
  }
  return [...calls.values()];
}

const projectDir = findProjectDir(opt.dir);
const session = pickSession(projectDir, opt.session);
let calls = scan(path.join(projectDir, `${session}.jsonl`), "лід");
const subDir = path.join(projectDir, session, "subagents");
if (fs.existsSync(subDir)) {
  for (const f of fs.readdirSync(subDir).filter((f) => f.endsWith(".jsonl")).sort()) {
    const full = path.join(subDir, f);
    calls = calls.concat(scan(full, nameOf(full, f.replace(/^agent-|\.jsonl$/g, ""))));
  }
}
calls.sort((a, b) => a.ts.localeCompare(b.ts));

console.log(`сесія ${session}\n${projectDir}\n`);
if (!calls.length) {
  console.log("Викликів SendMessage у цій сесії немає.");
  console.log("Якщо прогін був в іншій сесії, вкажи її: make messages SESSION=<id> (список: make cost LIST=1).");
  process.exit(0);
}
const mark = (r) => (r?.success === true ? "OK  " : r?.success === false ? "FAIL" : "??  ");
for (const c of calls) {
  const t = c.ts ? new Date(c.ts).toLocaleTimeString("uk-UA", { hour12: false }) : "--:--:--"; // локальний час
  console.log(`${t}  ${mark(c.result)}  ${c.from} → ${c.to}${c.summary ? `  «${c.summary}»` : ""}`);
  if (c.result && c.result.success !== true) console.log(`           результат: ${c.result.message}`);
  if (opt.full) console.log(`           ${c.message.replace(/\n/g, "\n           ")}`);
}
// Лист ліду тіммейт адресує як "main" (головна сесія) або як team-lead / ім'я ліда.
const toLead = (to) => to === "main" || /lead/i.test(to);
const peer = calls.filter((c) => c.from !== "лід" && !toLead(c.to));
const peerOk = peer.filter((c) => c.result?.success === true);
console.log(`\nУсього викликів: ${calls.length}. Між тіммейтами напряму: ${peer.length}, з них дійшло: ${peerOk.length}.`);
console.log("Для здачі підійде рядок OK між двома тіммейтами і відповідь адресата нижче за часом (make messages FULL=1 покаже текст).");
