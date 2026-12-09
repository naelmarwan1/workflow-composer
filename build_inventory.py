#!/usr/bin/env python3
"""Scan the installed Claude Code plugins and user skills; inline them and the config into the composer page.

Usage: build_inventory.py [--claude-dir ~/.claude] [--config composer.config.json] [--out index.html]
                          [--local composer.local.json | --no-local] [--repos owner/a,owner/b | --no-repos | --gh-user login,login|all]
"""
from __future__ import annotations

import argparse, base64, datetime, json, os, pathlib, re, subprocess, sys

HERE = pathlib.Path(__file__).parent


def frontmatter(text):
    m = re.match(r"^---\s*\n(.*?)\n---", text, re.S)
    if not m:
        return {}
    out, key, buf = {}, None, []
    for line in m.group(1).splitlines():
        top = re.match(r"^([A-Za-z_-]+):\s*(.*)$", line)
        if top:
            if key:
                out[key] = " ".join(buf).strip()
            key, val = top.group(1), top.group(2).strip()
            buf = [] if val in (">", ">-", "|", "|-", "") else [val]
        elif key:
            buf.append(line.strip())
    if key:
        out[key] = " ".join(buf).strip()
    return {k: v[1:-1] if len(v) > 1 and v[0] == v[-1] and v[0] in "\"'" else v for k, v in out.items()}


def scan_dir(root, plugin, market):
    """Skills (skills/*/SKILL.md and commands/*.md) and agents (agents/*.md) under one plugin or user root."""
    items, seen = [], set()
    for kind, pattern in (("skill", "skills/*/SKILL.md"), ("skill", "commands/*.md"), ("agent", "agents/*.md")):
        for f in sorted(root.glob(pattern)):
            fm = frontmatter(f.read_text(errors="replace"))
            name = fm.get("name") or (f.parent.name if f.name == "SKILL.md" else f.stem)
            qualified = f"{plugin}:{name}"
            if qualified in seen:  # a command that shadows a skill of the same name
                continue
            seen.add(qualified)
            items.append({
                "id": qualified, "name": name, "plugin": plugin, "market": market, "kind": kind,
                "desc": fm.get("description", "")[:600], "hint": fm.get("argument-hint", "")[:200],
                "tools": fm.get("tools", "") if kind == "agent" else "",
            })
    return items


def market_url(src):
    if not isinstance(src, dict):
        return ""
    if src.get("source") == "github" and src.get("repo"):
        return f"https://github.com/{src['repo']}.git"
    return src.get("url", "") if src.get("source") == "git" else ""


def scan(claude_dir):
    plugins_dir = claude_dir / "plugins"
    installed = json.loads((plugins_dir / "installed_plugins.json").read_text()).get("plugins", {}) \
        if (plugins_dir / "installed_plugins.json").exists() else {}
    known = json.loads((plugins_dir / "known_marketplaces.json").read_text()) \
        if (plugins_dir / "known_marketplaces.json").exists() else {}
    settings = claude_dir / "settings.json"
    enabled = json.loads(settings.read_text()).get("enabledPlugins", {}) if settings.exists() else {}
    items, markets = [], {}
    for key, entries in sorted(installed.items()):
        if enabled.get(key) is False:
            print(f"skip {key}: disabled in settings.json", file=sys.stderr)
            continue
        plugin, _, market = key.partition("@")
        path = next((e.get("installPath") for e in entries if e.get("scope") == "user"), None) or entries[0].get("installPath")
        root = plugins_dir / (path or "")  # relative paths resolve under plugins/ (used by the test fixture)
        if not path or not root.is_dir():
            print(f"skip {key}: install path {path!r} is missing", file=sys.stderr)
            continue
        markets[market] = market_url(known.get(market, {}).get("source"))
        items += scan_dir(root, plugin, market)
    items += scan_dir(claude_dir, "user", "")
    return items, markets


def gh(*args, token=None):
    env = {**os.environ, "GH_TOKEN": token} if token else None  # run as one login instead of the active one
    try:
        r = subprocess.run(["gh", *args], capture_output=True, text=True, timeout=60, check=False, env=env)
    except (OSError, subprocess.TimeoutExpired):
        return None
    return r.stdout if r.returncode == 0 else None


def gh_logins(which):
    """The logins named in --gh-user, or for "all" every github.com account gh is logged in to."""
    if which.strip() != "all":
        return [u.strip() for u in which.split(",") if u.strip()]
    hosts = json.loads(gh("auth", "status", "--json", "hosts") or "{}").get("hosts", {})
    return [acc["login"] for acc in hosts.get("github.com", []) if acc.get("state") == "success"]


def repos_as(token=None):
    """Repositories one login can push to: its own and those of its orgs. Empty when gh is missing or logged out."""
    me = (gh("api", "user", "--jq", ".login", token=token) or "").strip()
    owners = ([me] if me else []) + (gh("api", "user/orgs", "--jq", ".[].login", token=token) or "").split()
    out = []
    for owner in owners:
        listed = gh("repo", "list", owner, "--limit", "1000", "--no-archived", "--json", "nameWithOwner,viewerPermission", token=token)
        out += sorted(r["nameWithOwner"] for r in json.loads(listed or "[]") if r["viewerPermission"] in ("ADMIN", "MAINTAIN", "WRITE"))
    return out


def repos(logins=None):
    """Push targets of the active gh login, or of each login given, merged."""
    if not logins:
        return repos_as()
    out = []
    for login in logins:
        token = (gh("auth", "token", "--user", login) or "").strip()
        if not token:
            print(f"skip gh user {login}: not logged in (gh auth login)", file=sys.stderr)
            continue
        out += [r for r in repos_as(token) if r not in out]
    return out


SECTIONS = ("types", "systems", "needs", "contracts", "writes_only")


def read_config(path):
    cfg = json.loads(path.read_text())
    for k in SECTIONS:  # "_about" keys are comments
        cfg[k] = {n: v for n, v in cfg.get(k, {}).items() if not n.startswith("_")}
    return cfg


def merge(base, local):
    """Layer a local config on the default one.

    An entry replaces the default entry with its key; null removes it. A skill the local file puts in contracts
    leaves writes_only, and the other way round. A template replaces the one with its k, {"k": ..., "remove": true}
    removes it, and a new k is appended.
    """
    out = {k: dict(base.get(k, {})) for k in SECTIONS}
    for k in SECTIONS:
        for n, v in local.get(k, {}).items():
            if v is None:
                out[k].pop(n, None)
            else:
                out[k][n] = v
    for a, b in (("contracts", "writes_only"), ("writes_only", "contracts")):
        for n, v in local.get(a, {}).items():
            if v is not None and n not in local.get(b, {}):
                out[b].pop(n, None)
    tpl = {t["k"]: t for t in base.get("templates", [])}
    for t in local.get("templates", []):
        assert t.get("k"), "every local template needs a k"
        if t.get("remove"):
            tpl.pop(t["k"], None)
        else:
            tpl[t["k"]] = t
    out["templates"] = list(tpl.values())
    return out


def load_config(path, by_id, local=None):
    """Validate the config (plus the local overlay, if any) and attach contracts to inventory items.
    Contracts for skills not installed are dropped."""
    cfg = read_config(path)
    if local and local.exists():
        cfg = merge(cfg, read_config(local))
        path = f"{path} + {local}"
    types, systems, needs = cfg.get("types", {}), cfg.get("systems", {}), cfg.get("needs", {})
    for t in ("text", "verdict", "report"):
        assert t in types, f"{path}: types must define {t!r}"
    for k, t in types.items():
        assert t.get("label"), f"{path}: type {k} needs a label"
        assert t.get("match") or not t.get("start"), f"{path}: start type {k} needs a match pattern"
        if t.get("match"):
            re.compile(t["match"])

    def known_types(k, groups):
        for t in groups:
            assert t.split(":")[0].rstrip("?") in types, f"{path}: {k} uses unknown type {t!r}"

    def check_writes(k, c):
        for w in c.get("writes", []):
            assert w.split(":")[0] in systems, f"{path}: {k} writes to unknown system {w!r}"
        for n in c.get("needs", []):
            assert n in needs or n in systems, f"{path}: {k} needs unknown resource {n!r}"

    dropped = []
    for k, c in cfg.get("contracts", {}).items():
        assert isinstance(c.get("in"), list) and isinstance(c.get("out"), list), f"{path}: {k}: in/out must be lists"
        for g in c["in"]:
            known_types(k, g)
        known_types(k, c["out"])
        check_writes(k, c)
        if k in by_id:
            by_id[k]["c"] = c
        else:
            dropped.append(k)
    for k, w in cfg.get("writes_only", {}).items():
        assert isinstance(w.get("writes"), list) and w["writes"], f"{path}: {k}: writes must be a non-empty list"
        assert k not in cfg.get("contracts", {}), f"{path}: {k} is in both contracts and writes_only"
        check_writes(k, w)
        if k in by_id:
            by_id[k]["w"] = w
        else:
            dropped.append(k)
    if dropped:
        print(f"{len(dropped)} contracts name skills that are not installed (ignored): {', '.join(sorted(dropped))}", file=sys.stderr)
    for t in cfg.get("templates", []):
        assert t.get("k") and t.get("title") and t.get("wf", {}).get("steps"), f"{path}: template needs k, title and wf.steps"
    return {k: cfg.get(k, d) for k, d in (("types", {}), ("systems", {}), ("needs", {}), ("templates", []))}


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--claude-dir", type=pathlib.Path, default=pathlib.Path.home() / ".claude")
    ap.add_argument("--config", type=pathlib.Path, default=HERE / "composer.config.json")
    ap.add_argument("--out", type=pathlib.Path, default=HERE / "index.html")
    lg = ap.add_mutually_exclusive_group()
    lg.add_argument("--local", type=pathlib.Path, default=HERE / "composer.local.json",
                    help="your own additions on top of --config; skipped when the file does not exist")
    lg.add_argument("--no-local", action="store_true", help="ignore the local overlay")
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--repos", help="comma-separated owner/name list for the PR command (skips the gh lookup)")
    g.add_argument("--no-repos", action="store_true", help="skip the gh lookup; the page has no PR command")
    g.add_argument("--gh-user", help="comma-separated gh logins to list repos for, or 'all' for every logged-in account")
    a = ap.parse_args()

    items, markets = scan(a.claude_dir)
    assert items and all(i["name"] and i["plugin"] for i in items), f"empty or malformed inventory under {a.claude_dir}"
    by_id = {i["id"]: i for i in items}
    local = None if a.no_local else a.local
    cfg = load_config(a.config, by_id, local)
    pushable = [] if a.no_repos else [r.strip() for r in a.repos.split(",") if r.strip()] if a.repos else repos(gh_logins(a.gh_user) if a.gh_user else None)

    js = lambda v: json.dumps(v, ensure_ascii=False).replace("</", "<\\/")
    page = (HERE / "composer.template.html").read_text()
    for marker, value in (("/*INVENTORY*/[]", js(items)), ('/*BUILT*/""', js(datetime.date.today().isoformat())),
                          ("/*REPOS*/[]", js(pushable)), ("/*MARKETS*/{}", js(markets)), ("/*CONFIG*/{}", js(cfg))):
        assert marker in page, f"template lost its {marker} marker"
        page = page.replace(marker, value)
    page = page.replace("/*FONT*/", "data:font/woff2;base64," + base64.b64encode((HERE / "fonts/barlow-semi-condensed-600-latin.woff2").read_bytes()).decode())
    a.out.write_text(page)
    print(f"{len(items)} items ({sum(i['kind'] == 'skill' for i in items)} skills, {sum(i['kind'] == 'agent' for i in items)} agents, "
          f"{sum('c' in i for i in items)} contracts, {sum('w' in i for i in items)} writes-only, {len(markets)} marketplaces, "
          f"{len(pushable)} repos{', local overlay ' + str(local) if local and local.exists() else ''}) -> {a.out}")


if __name__ == "__main__":
    main()
