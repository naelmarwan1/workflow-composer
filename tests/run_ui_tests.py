#!/usr/bin/env python3
"""Build the page from the test fixture, then run ui-tests.js in headless Chrome at several widths; print failures.

Also builds the default composer.config.json against the fixture, so a config error fails here too, and checks the
composer.local.json overlay merge. Your own composer.local.json is never read here.
"""
from __future__ import annotations

import html, json, os, pathlib, re, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parent
FIX = HERE / "fixture"
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")


def build(config, out, local=None):
    r = subprocess.run([sys.executable, str(ROOT / "build_inventory.py"), "--claude-dir", str(FIX / "claude"),
                        "--config", str(config), *(["--local", str(local)] if local else ["--no-local"]),
                        "--repos", "me/app,acme/web", "--out", str(out)],
                       capture_output=True, text=True, check=False)
    assert r.returncode == 0, f"build failed for {config.name}:\n{r.stderr}"
    return r.stdout + r.stderr


def run(page, width, theme):
    if theme:
        page = page.replace("<html lang=\"en\">", f"<html lang=\"en\" data-theme=\"{theme}\">", 1)
    page += "<script>" + (HERE / "ui-tests.js").read_text() + "</script>"
    with tempfile.TemporaryDirectory() as d:
        f = pathlib.Path(d) / "t.html"
        f.write_text(page)
        dom = subprocess.run([CHROME, "--headless=new", "--disable-gpu", f"--window-size={width},900",
                              "--virtual-time-budget=5000", "--dump-dom", f.as_uri()],
                             check=False, capture_output=True, text=True, timeout=90).stdout
    m = re.search(r'<pre id="ui-results">(.*?)</pre>', dom, re.S)
    assert m, "test results missing: the page or the suite crashed"
    return json.loads(html.unescape(m.group(1)))


def check_merge():
    sys.path.insert(0, str(ROOT))
    from build_inventory import merge, read_config
    base, local = read_config(FIX / "config.json"), read_config(FIX / "local.json")
    m = merge(base, local)
    assert m["types"]["plan"]["label"] == "test plan" and m["types"]["doc"] == base["types"]["doc"], "type replace"
    assert "core:digest" not in m["contracts"] and "core:fix-bug" in m["contracts"], "null removes, others stay"
    assert m["contracts"]["extra:push-fix"]["in"] == [["text"]] and "extra:push-fix" not in m["writes_only"], "contract leaves writes_only"
    assert "extra:set-flags" in m["writes_only"], "untouched writes_only stays"
    ks = [t["k"] for t in m["templates"]]
    assert ks == ["story-pr", "plan-publish", "hidden", "local-one"], ks
    assert base["contracts"].get("core:digest") and "extra:push-fix" in base["writes_only"], "merge must not mutate the base"
    back = merge(m, {"writes_only": {"extra:push-fix": {"writes": ["github"]}}})
    assert "extra:push-fix" not in back["contracts"], "writes_only entry leaves contracts"


def check_gh_users():
    import build_inventory as bi
    fake = {  # login -> owner -> [(repo, permission)]
        "me": {"me": [("me/app", "ADMIN"), ("me/old", "READ")], "acme": [("acme/web", "WRITE")]},
        "work": {"work": [("work/svc", "WRITE")], "acme": [("acme/web", "MAINTAIN")]},
    }
    def gh(*args, token=None):
        if args[:2] == ("auth", "token"):
            return f"tok-{args[3]}" if args[3] in fake else None
        if args[:2] == ("auth", "status"):
            return json.dumps({"hosts": {"github.com": [{"login": "me", "state": "success"}, {"login": "work", "state": "success"},
                                                         {"login": "gone", "state": "error"}]}})
        login = token[4:] if token else "me"
        if args[1] == "user":
            return login
        if args[1] == "user/orgs":
            return "\n".join(o for o in fake[login] if o != login)
        return json.dumps([{"nameWithOwner": n, "viewerPermission": p} for n, p in fake[login][args[2]]])
    real, bi.gh = bi.gh, gh
    try:
        assert bi.repos() == ["me/app", "acme/web"], bi.repos()
        assert bi.repos(["work"]) == ["work/svc", "acme/web"], "runs as the named login"
        assert bi.repos(bi.gh_logins("all")) == ["me/app", "acme/web", "work/svc"], "all: merged, deduped, failed login skipped"
        assert bi.repos(bi.gh_logins("work, nobody")) == ["work/svc", "acme/web"], "unknown login skipped"
    finally:
        bi.gh = real


def main():
    check_merge()
    check_gh_users()
    with tempfile.TemporaryDirectory() as d:
        log = build(FIX / "config.json", pathlib.Path(d) / "overlay.html", FIX / "local.json")
        assert "11 contracts, 1 writes-only" in log and "local overlay" in log, log
        log = build(ROOT / "composer.config.json", pathlib.Path(d) / "default.html")
        assert "0 contracts" in log and "skip gone@demo-market" in log and "skip off@demo-market: disabled" in log, log
        log = build(FIX / "config.json", pathlib.Path(d) / "index.html")
        assert "18 items" in log and "1 contracts name skills that are not installed" in log, log
        page = (pathlib.Path(d) / "index.html").read_text()
    print("build: default config validates; overlay merges; fixture builds 18 items")
    failed = 0
    for width, theme in ((1280, ""), (768, ""), (360, ""), (1280, "dark")):
        res = run(page, width, theme)
        bad = [r for r in res if not r["pass"]]
        failed += len(bad)
        vp = next((r["name"] for r in res if r["name"].startswith("viewport")), "viewport ?")
        print(f"{width}px {theme or 'light'} ({vp}): {len(res) - len(bad)}/{len(res)} passed")
        for r in bad:
            print(f"  FAIL {r['name']}: {r['detail']}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
