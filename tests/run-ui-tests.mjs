#!/usr/bin/env node
// Build the page from the test fixture, then run ui-tests.js in headless Chrome at several widths; print failures.
// Also builds the default composer.config.json against the fixture, so a config error fails here too, and checks the
// composer.local.json overlay merge and the --gh-user repo lookup. Your own ~/.claude is never read here.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { fmContract, ghLogins, loadConfig, merge, readConfig, repos, scan } from "../cli.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(HERE);
const FIX = path.join(HERE, "fixture");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function build(config, out, local) {
  const r = spawnSync(process.execPath, [path.join(ROOT, "cli.mjs"), "--claude-dir", path.join(FIX, "claude"), "--config", config,
    ...(local ? ["--local", local] : ["--no-local"]), "--repos", "me/app,acme/web", "--out", out, "--no-open"], { encoding: "utf8" });
  assert.equal(r.status, 0, `build failed for ${path.basename(config)}:\n${r.stderr}`);
  return r.stdout + r.stderr;
}

const unescape = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (_, e) =>
  e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1))
    : { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }[e.toLowerCase()]);

function run(page, width, theme) {
  if (theme) page = page.replace('<html lang="en">', `<html lang="en" data-theme="${theme}">`);
  page += `<script>${fs.readFileSync(path.join(HERE, "ui-tests.js"), "utf8")}</script>`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wfc-"));
  try {
    const f = path.join(dir, "t.html");
    fs.writeFileSync(f, page);
    const dom = spawnSync(CHROME, ["--headless=new", "--disable-gpu", `--window-size=${width},900`, "--virtual-time-budget=5000",
      "--dump-dom", pathToFileURL(f).href], { encoding: "utf8", timeout: 90000, maxBuffer: 64 << 20 }).stdout || "";
    const m = /<pre id="ui-results">([\s\S]*?)<\/pre>/.exec(dom);
    assert.ok(m, "test results missing: the page or the suite crashed");
    return JSON.parse(unescape(m[1]));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function checkMerge() {
  const base = readConfig(path.join(FIX, "config.json")), local = readConfig(path.join(FIX, "local.json"));
  const m = merge(base, local);
  assert.ok(m.types.plan.label === "test plan" && m.types.doc === base.types.doc, "type replace");
  assert.ok(!("core:digest" in m.contracts) && "core:fix-bug" in m.contracts, "null removes, others stay");
  assert.deepEqual(m.contracts["extra:push-fix"].in, [["text"]], "contract from local");
  assert.ok(!("extra:push-fix" in m.writes_only), "contract leaves writes_only");
  assert.ok("extra:set-flags" in m.writes_only, "untouched writes_only stays");
  assert.deepEqual(m.templates.map(t => t.k), ["story-pr", "plan-publish", "hidden", "local-one"]);
  assert.ok(base.contracts["core:digest"] && "extra:push-fix" in base.writes_only, "merge must not mutate the base");
  const back = merge(m, { writes_only: { "extra:push-fix": { writes: ["github"] } } });
  assert.ok(!("extra:push-fix" in back.contracts), "writes_only entry leaves contracts");
}

function checkGhUsers() {
  const fake = { // login -> owner -> [[repo, permission]]
    me: { me: [["me/app", "ADMIN"], ["me/old", "READ"]], acme: [["acme/web", "WRITE"]] },
    work: { work: [["work/svc", "WRITE"]], acme: [["acme/web", "MAINTAIN"]] },
  };
  const gh = (args, token) => {
    if (args[0] === "auth" && args[1] === "token") return args[3] in fake ? `tok-${args[3]}` : null;
    if (args[0] === "auth" && args[1] === "status")
      return JSON.stringify({ hosts: { "github.com": [{ login: "me", state: "success" }, { login: "work", state: "success" }, { login: "gone", state: "error" }] } });
    const login = token ? token.slice(4) : "me";
    if (args[1] === "user") return login;
    if (args[1] === "user/orgs") return Object.keys(fake[login]).filter(o => o !== login).join("\n");
    return JSON.stringify(fake[login][args[2]].map(([nameWithOwner, viewerPermission]) => ({ nameWithOwner, viewerPermission })));
  };
  assert.deepEqual(repos(null, gh), ["me/app", "acme/web"]);
  assert.deepEqual(repos(["work"], gh), ["work/svc", "acme/web"], "runs as the named login");
  assert.deepEqual(repos(ghLogins("all", gh), gh), ["me/app", "acme/web", "work/svc"], "all: merged, deduped, failed login skipped");
  assert.deepEqual(repos(ghLogins("work, nobody", gh), gh), ["work/svc", "acme/web"], "unknown login skipped");
}

function checkOwnContracts() {
  const fm = s => fmContract(`---\nname: x\n${s}\n---\nbody`);
  assert.deepEqual(fm("contract: {in: [[issue_key, env], [text]], out: [plan?, doc:--save], writes: [jira:--comment], own_gate: \"\"}"),
    { in: [["issue_key", "env"], ["text"]], out: ["plan?", "doc:--save"], writes: ["jira:--comment"], own_gate: "" }, "flow style");
  assert.deepEqual(fm("contract:\n  in: [[text],\n       [doc]]\n  out: [report]\ndescription: after"),
    { in: [["text"], ["doc"]], out: ["report"] }, "block style, a list over two lines");
  assert.equal(fm("description: no contract"), null);
  assert.throws(() => fm("contract: {in: [[text]]"));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "wfc-own-"));
  const load = (config, local) => {
    const { items } = scan(path.join(FIX, "claude")), byId = Object.fromEntries(items.map(i => [i.id, i]));
    loadConfig(config, byId, local);
    return byId;
  };
  try {
    let byId = load(path.join(FIX, "config.json"), null);
    const own = { in: [["text"]], out: ["report"] };
    assert.deepEqual(byId["extra:quick"].c, own, "a skill's own contract is used");
    assert.ok(!byId["core:detect-flaky"].c, "an own contract with an unknown type is skipped");
    assert.ok(!JSON.stringify(byId["extra:quick"]).includes("own"), "own contracts stay out of the page's inventory");
    const cfg = readConfig(path.join(FIX, "config.json"));
    cfg.contracts["extra:quick"] = { in: [["doc"]], out: ["plan"] };
    fs.writeFileSync(path.join(tmp, "config.json"), JSON.stringify(cfg));
    fs.writeFileSync(path.join(tmp, "local.json"), JSON.stringify({ contracts: { "extra:quick": null } }));
    assert.deepEqual(load(path.join(tmp, "config.json"), null)["extra:quick"].c, own, "the skill's own contract wins over --config");
    assert.ok(!load(path.join(FIX, "config.json"), path.join(tmp, "local.json"))["extra:quick"].c, "the local overlay can remove it");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

checkMerge();
checkOwnContracts();
checkGhUsers();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wfc-build-"));
let page;
try {
  let log = build(path.join(FIX, "config.json"), path.join(dir, "overlay.html"), path.join(FIX, "local.json"));
  assert.ok(log.includes("12 contracts, 1 writes-only") && log.includes("local overlay")
    && log.includes("1 contracts come from the skills' own frontmatter")
    && log.includes("skip a skill's own contract: ") && log.includes("core:detect-flaky uses unknown type 'flaky_list'"), log);
  log = build(path.join(ROOT, "composer.config.json"), path.join(dir, "default.html"));
  assert.ok(log.includes("1 contracts") && log.includes("skip gone@demo-market") && log.includes("skip off@demo-market: disabled"), log);
  log = build(path.join(FIX, "config.json"), path.join(dir, "index.html"));
  assert.ok(log.includes("18 items") && log.includes("1 contracts name skills that are not installed")
    && log.includes("1 contracts were written for an older version of their skill; check them, then update their sig: core:walkthrough (now "), log);
  page = fs.readFileSync(path.join(dir, "index.html"), "utf8");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log("build: default config validates; overlay merges; fixture builds 18 items");
let failed = 0;
for (const [width, theme] of [[1280, ""], [768, ""], [360, ""], [1280, "dark"]]) {
  const res = run(page, width, theme), bad = res.filter(r => !r.pass);
  failed += bad.length;
  const vp = res.find(r => r.name.startsWith("viewport"))?.name || "viewport ?";
  console.log(`${width}px ${theme || "light"} (${vp}): ${res.length - bad.length}/${res.length} passed`);
  for (const r of bad) console.log(`  FAIL ${r.name}: ${r.detail}`);
}
process.exit(failed ? 1 : 0);
