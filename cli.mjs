#!/usr/bin/env node
// Scan the installed Claude Code plugins and user skills; inline them and the config into the composer page.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const USAGE = `Usage: claude-workflow-composer [options]

  --claude-dir DIR        Claude Code folder to scan (default ~/.claude)
  --config FILE           contracts, types and templates (default: the bundled composer.config.json)
  --local FILE            your own additions on top of --config (default <claude-dir>/composer.local.json, if it exists)
  --no-local              ignore the local overlay
  --out FILE              where to write the page (default <claude-dir>/workflow-composer.html)
  --repos a/b,c/d         repos for the PR command (skips the gh lookup)
  --no-repos              skip the gh lookup; the page has no PR command
  --gh-user LOGIN[,...]   list repos for these gh logins, or "all" for every logged-in account
  --open / --no-open      open the page when done (default: open when run in a terminal)
  -h, --help              show this help`;

const check = (ok, msg) => { if (!ok) throw new Error(msg); };
const clip = (s, n) => Array.from(s).slice(0, n).join("");
const readJson = f => JSON.parse(fs.readFileSync(f, "utf8"));
const isDir = p => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };

export function frontmatter(text) {
  const m = /^---\s*\n([\s\S]*?)\n---/.exec(text);
  if (!m) return {};
  const out = {};
  let key = null, buf = [];
  for (const line of m[1].split(/\r\n|\r|\n/)) {
    const top = /^([A-Za-z_-]+):\s*(.*)$/.exec(line);
    if (top) {
      if (key) out[key] = buf.join(" ").trim();
      key = top[1];
      const val = top[2].trim();
      buf = [">", ">-", "|", "|-", ""].includes(val) ? [] : [val];
    } else if (key) buf.push(line.trim());
  }
  if (key) out[key] = buf.join(" ").trim();
  for (const [k, v] of Object.entries(out))
    if (v.length > 1 && v[0] === v.at(-1) && `"'`.includes(v[0])) out[k] = v.slice(1, -1);
  return out;
}

export function fmContract(text) {
  // The skill's own contract: "contract:" in its frontmatter, as a YAML flow mapping ({in: [[text]], out: [plan]})
  // or as indented "key: [list]" lines. Plain words are quoted, then the result is read as JSON. null when absent.
  const fm = /^---\s*\n([\s\S]*?)\n---/.exec(text)?.[1];
  const m = fm && /^contract:[ \t]*(.*(?:\r?\n[ \t]+.*)*)/m.exec(fm);
  if (!m) return null;
  let src = m[1].trim();
  if (!src.startsWith("{")) // block style: a new "key:" line starts the next entry, other lines continue the last one
    src = `{${src.split(/\r?\n/).map(l => l.trim()).filter(Boolean).reduce((a, l) => !a ? l : a + (/^\w+:/.test(l) ? ", " : " ") + l, "")}}`;
  const c = JSON.parse(src.replace(/"(?:[^"\\]|\\.)*"|[^\s{}[\],"]+/g,
    t => t[0] === '"' ? t : t.endsWith(":") ? `"${t.slice(0, -1)}":` : `"${t}"`));
  check(c && typeof c === "object" && !Array.isArray(c), "contract must be a mapping");
  return c;
}

function files(root, kind) {
  // skills/*/SKILL.md, commands/*.md or agents/*.md under root, sorted by path
  const list = (dir, keep) => { try { return fs.readdirSync(path.join(root, dir)).filter(keep).map(n => path.join(dir, n)); } catch { return []; } };
  const found = kind === "skills"
    ? list("skills", n => fs.existsSync(path.join(root, "skills", n, "SKILL.md"))).map(d => path.join(d, "SKILL.md"))
    : list(kind, n => n.endsWith(".md") && fs.statSync(path.join(root, kind, n), { throwIfNoEntry: false })?.isFile());
  return found.map(f => path.join(root, f)).sort(bySegments);
}

function bySegments(a, b) {
  // "skills/caveman" before "skills/caveman-commit": compare folder by folder, not as one string
  const [x, y] = [a.split(path.sep), b.split(path.sep)];
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return x.length - y.length;
}

export function scanDir(root, plugin, market) {
  // Skills (skills/*/SKILL.md and commands/*.md) and agents (agents/*.md) under one plugin or user root.
  const items = [], seen = new Set();
  for (const [kind, where] of [["skill", "skills"], ["skill", "commands"], ["agent", "agents"]]) {
    for (const f of files(root, where)) {
      const text = fs.readFileSync(f, "utf8"), fm = frontmatter(text);
      const name = fm.name || (path.basename(f) === "SKILL.md" ? path.basename(path.dirname(f)) : path.basename(f, ".md"));
      const id = `${plugin}:${name}`;
      if (seen.has(id)) continue; // a command that shadows a skill of the same name
      seen.add(id);
      let own = null;
      try { own = fmContract(text); } catch (e) { console.error(`skip the contract in ${f}: ${e.message}`); }
      items.push({ id, name, plugin, market, kind, desc: clip(fm.description || "", 600),
        hint: clip(fm["argument-hint"] || "", 200), tools: kind === "agent" ? fm.tools || "" : "",
        sig: createHash("sha256").update(text).digest("hex").slice(0, 8) }); // a contract's sig names the version it was written for
      // not enumerable: kept out of the page's inventory JSON
      if (own) Object.defineProperty(items.at(-1), "own", { value: { c: own, file: f } });
    }
  }
  return items;
}

export function marketUrl(src) {
  if (!src || typeof src !== "object") return "";
  if (src.source === "github" && src.repo) return `https://github.com/${src.repo}.git`;
  return src.source === "git" ? src.url || "" : "";
}

export function scan(claudeDir) {
  const pluginsDir = path.join(claudeDir, "plugins");
  const opt = (f, d) => (fs.existsSync(f) ? readJson(f) : d);
  const installed = opt(path.join(pluginsDir, "installed_plugins.json"), {}).plugins || {};
  const known = opt(path.join(pluginsDir, "known_marketplaces.json"), {});
  const enabled = opt(path.join(claudeDir, "settings.json"), {}).enabledPlugins || {};
  let items = [];
  const markets = {};
  for (const key of Object.keys(installed).sort()) {
    if (enabled[key] === false) { console.error(`skip ${key}: disabled in settings.json`); continue; }
    const at = key.indexOf("@");
    const [plugin, market] = at < 0 ? [key, ""] : [key.slice(0, at), key.slice(at + 1)];
    const entries = installed[key];
    const p = entries.find(e => e.scope === "user")?.installPath || entries[0]?.installPath;
    const root = path.resolve(pluginsDir, p || ""); // relative paths resolve under plugins/ (used by the test fixture)
    if (!p || !isDir(root)) { console.error(`skip ${key}: install path ${JSON.stringify(p ?? null)} is missing`); continue; }
    markets[market] = marketUrl(known[market]?.source);
    items = items.concat(scanDir(root, plugin, market));
  }
  return { items: items.concat(scanDir(claudeDir, "user", "")), markets };
}

export function gh(args, token) {
  const env = token ? { ...process.env, GH_TOKEN: token } : process.env; // run as one login instead of the active one
  const r = spawnSync("gh", args, { encoding: "utf8", timeout: 60000, env });
  return r.error || r.status !== 0 ? null : r.stdout;
}

export function ghLogins(which, run = gh) {
  // The logins named in --gh-user, or for "all" every github.com account gh is logged in to.
  if (which.trim() !== "all") return which.split(",").map(u => u.trim()).filter(Boolean);
  const hosts = JSON.parse(run(["auth", "status", "--json", "hosts"]) || "{}").hosts || {};
  return (hosts["github.com"] || []).filter(a => a.state === "success").map(a => a.login);
}

export function reposAs(token, run = gh) {
  // Repositories one login can push to: its own and those of its orgs. Empty when gh is missing or logged out.
  const me = (run(["api", "user", "--jq", ".login"], token) || "").trim();
  const owners = (me ? [me] : []).concat((run(["api", "user/orgs", "--jq", ".[].login"], token) || "").split(/\s+/).filter(Boolean));
  const out = [];
  for (const owner of owners) {
    const listed = run(["repo", "list", owner, "--limit", "1000", "--no-archived", "--json", "nameWithOwner,viewerPermission"], token);
    out.push(...JSON.parse(listed || "[]").filter(r => ["ADMIN", "MAINTAIN", "WRITE"].includes(r.viewerPermission)).map(r => r.nameWithOwner).sort());
  }
  return out;
}

export function repos(logins, run = gh) {
  // Push targets of the active gh login, or of each login given, merged.
  if (!logins?.length) return reposAs(undefined, run);
  const out = [];
  for (const login of logins) {
    const token = (run(["auth", "token", "--user", login]) || "").trim();
    if (!token) { console.error(`skip gh user ${login}: not logged in (gh auth login)`); continue; }
    for (const r of reposAs(token, run)) if (!out.includes(r)) out.push(r);
  }
  return out;
}

const SECTIONS = ["types", "systems", "needs", "contracts", "writes_only"];

export function readConfig(file) {
  const cfg = readJson(file);
  for (const k of SECTIONS) // "_about" keys are comments
    cfg[k] = Object.fromEntries(Object.entries(cfg[k] || {}).filter(([n]) => !n.startsWith("_")));
  return cfg;
}

export function merge(base, local) {
  // Layer a local config on the default one. An entry replaces the default entry with its key; null removes it.
  // A skill the local file puts in contracts leaves writes_only, and the other way round. A template replaces the
  // one with its k, {"k": ..., "remove": true} removes it, and a new k is appended.
  const out = Object.fromEntries(SECTIONS.map(k => [k, { ...(base[k] || {}) }]));
  for (const k of SECTIONS)
    for (const [n, v] of Object.entries(local[k] || {})) { if (v === null) delete out[k][n]; else out[k][n] = v; }
  for (const [a, b] of [["contracts", "writes_only"], ["writes_only", "contracts"]])
    for (const [n, v] of Object.entries(local[a] || {})) if (v !== null && !(n in (local[b] || {}))) delete out[b][n];
  const tpl = new Map((base.templates || []).map(t => [t.k, t]));
  for (const t of local.templates || []) {
    check(t.k, "every local template needs a k");
    if (t.remove) tpl.delete(t.k); else tpl.set(t.k, t);
  }
  out.templates = [...tpl.values()];
  return out;
}

export function loadConfig(file, byId, local) {
  // Validate the config (plus the local overlay, if any) and attach contracts to inventory items.
  // Contracts for skills not installed are dropped.
  // Layers, last wins: the --config file, then contracts the skills declare themselves, then the local overlay.
  const base = readConfig(file), loc = local && fs.existsSync(local) ? readConfig(local) : null;
  const where = loc ? `${file} + ${local}` : file;
  const top = loc ? merge(base, loc) : base;
  const types = top.types || {}, systems = top.systems || {}, needs = top.needs || {};
  for (const t of ["text", "verdict", "report"]) check(t in types, `${where}: types must define '${t}'`);
  for (const [k, t] of Object.entries(types)) {
    check(t.label, `${where}: type ${k} needs a label`);
    check(t.match || !t.start, `${where}: start type ${k} needs a match pattern`);
    if (t.match) new RegExp(t.match); // the page runs these as JS regexes
  }
  const knownTypes = (w, k, group) => {
    for (const t of group) check(t.split(":")[0].replace(/\?+$/, "") in types, `${w}: ${k} uses unknown type '${t}'`);
  };
  const checkWrites = (w, k, c) => {
    for (const s of c.writes || []) check(s.split(":")[0] in systems, `${w}: ${k} writes to unknown system '${s}'`);
    for (const n of c.needs || []) check(n in needs || n in systems, `${w}: ${k} needs unknown resource '${n}'`);
  };
  const validContract = (w, k, c) => {
    check(Array.isArray(c.in) && Array.isArray(c.out), `${w}: ${k}: in/out must be lists`);
    for (const g of c.in) { check(Array.isArray(g), `${w}: ${k}: each in group must be a list`); knownTypes(w, k, g); }
    knownTypes(w, k, c.out);
    checkWrites(w, k, c);
  };
  const validWrites = (w, k, x) => {
    check(Array.isArray(x.writes) && x.writes.length, `${w}: ${k}: writes must be a non-empty list`);
    checkWrites(w, k, x);
  };
  // A skill's own contract with in or out is a contract; with only writes, it is writes_only. A bad one is skipped.
  const own = { contracts: {}, writes_only: {} };
  for (const [k, i] of Object.entries(byId)) {
    if (!i.own) continue;
    const { c: { sig, ...c }, file: f } = i.own, full = "in" in c || "out" in c ? { in: [], out: [], ...c } : null; // sig: only config contracts need one
    try {
      if (full) validContract(f, k, full); else validWrites(f, k, c);
      own[full ? "contracts" : "writes_only"][k] = full || c;
    } catch (e) { console.error(`skip a skill's own contract: ${e.message}`); }
  }
  const fromSkills = Object.keys(own.contracts).length + Object.keys(own.writes_only).length;
  let cfg = merge(base, own);
  if (loc) cfg = merge(cfg, loc);
  const dropped = [], stale = [];
  const attach = (k, c, field) => {
    if (!byId[k]) return dropped.push(k);
    byId[k][field] = c;
    if (c.sig !== undefined) {
      check(/^[0-9a-f]{8}$/.test(c.sig), `${where}: ${k}: sig must be 8 hex characters (the start of the skill file's sha256)`);
      if (c.sig !== byId[k].sig) { byId[k].old = true; stale.push(`${k} (now ${byId[k].sig})`); }
    }
  };
  for (const [k, c] of Object.entries(cfg.contracts || {})) {
    validContract(where, k, c);
    attach(k, c, "c");
  }
  for (const [k, w] of Object.entries(cfg.writes_only || {})) {
    validWrites(where, k, w);
    check(!(k in (cfg.contracts || {})), `${where}: ${k} is in both contracts and writes_only`);
    attach(k, w, "w");
  }
  if (dropped.length) console.error(`${dropped.length} contracts name skills that are not installed (ignored): ${dropped.sort().join(", ")}`);
  if (fromSkills) console.error(`${fromSkills} contracts come from the skills' own frontmatter`);
  if (stale.length) console.error(`${stale.length} contracts were written for an older version of their skill; check them, then update their sig: ${stale.sort().join(", ")}`);
  for (const t of cfg.templates || []) check(t.k && t.title && t.wf?.steps?.length, `${where}: template needs k, title and wf.steps`);
  return { types, systems, needs, templates: cfg.templates || [] };
}

function openFile(file) {
  const [cmd, args] = process.platform === "darwin" ? ["open", [file]]
    : process.platform === "win32" ? ["cmd", ["/c", "start", "", file]] : ["xdg-open", [file]];
  try { spawn(cmd, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref(); } catch { /* no opener: the path is printed */ }
}

export function main(argv = process.argv.slice(2)) {
  const { values: a } = parseArgs({ args: argv, options: {
    "claude-dir": { type: "string" }, config: { type: "string" }, out: { type: "string" },
    local: { type: "string" }, "no-local": { type: "boolean" },
    repos: { type: "string" }, "no-repos": { type: "boolean" }, "gh-user": { type: "string" },
    open: { type: "boolean" }, "no-open": { type: "boolean" }, help: { type: "boolean", short: "h" },
  } });
  if (a.help) { console.log(USAGE); return; }
  check(!(a.local && a["no-local"]), "--local and --no-local cannot be used together");
  check([a.repos, a["no-repos"], a["gh-user"]].filter(Boolean).length <= 1, "use only one of --repos, --no-repos and --gh-user");
  check(!(a.open && a["no-open"]), "--open and --no-open cannot be used together");

  const claudeDir = path.resolve(a["claude-dir"] || path.join(os.homedir(), ".claude"));
  const config = path.resolve(a.config || path.join(HERE, "composer.config.json"));
  const out = path.resolve(a.out || path.join(claudeDir, "workflow-composer.html"));
  const local = a["no-local"] ? null : path.resolve(a.local || path.join(claudeDir, "composer.local.json"));

  const { items, markets } = scan(claudeDir);
  check(items.length && items.every(i => i.name && i.plugin), `empty or malformed inventory under ${claudeDir}`);
  const byId = Object.fromEntries(items.map(i => [i.id, i]));
  const cfg = loadConfig(config, byId, local);
  const pushable = a["no-repos"] ? [] : a.repos ? a.repos.split(",").map(r => r.trim()).filter(Boolean)
    : repos(a["gh-user"] ? ghLogins(a["gh-user"]) : null);

  const js = v => JSON.stringify(v).replaceAll("</", "<\\/");
  const d = new Date(), today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  let page = fs.readFileSync(path.join(HERE, "composer.template.html"), "utf8");
  for (const [marker, value] of [["/*INVENTORY*/[]", js(items)], ['/*BUILT*/""', js(today)], ["/*REPOS*/[]", js(pushable)],
    ["/*MARKETS*/{}", js(markets)], ["/*CONFIG*/{}", js(cfg)]]) {
    check(page.includes(marker), `template lost its ${marker} marker`);
    page = page.split(marker).join(value); // split/join: no $-patterns in the replacement
  }
  const font = fs.readFileSync(path.join(HERE, "fonts/barlow-semi-condensed-600-latin.woff2")).toString("base64");
  page = page.split("/*FONT*/").join(`data:font/woff2;base64,${font}`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, page);
  const n = f => items.filter(f).length;
  console.log(`${items.length} items (${n(i => i.kind === "skill")} skills, ${n(i => i.kind === "agent")} agents, ` +
    `${n(i => "c" in i)} contracts, ${n(i => "w" in i)} writes-only, ${Object.keys(markets).length} marketplaces, ` +
    `${pushable.length} repos${local && fs.existsSync(local) ? `, local overlay ${local}` : ""}) -> ${out}`);
  if (a.open || (!a["no-open"] && process.stdout.isTTY)) openFile(out);
}

const invoked = process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (invoked) {
  try { main(); } catch (e) { console.error(`error: ${e.message}\nRun with --help for the options.`); process.exit(1); }
}
