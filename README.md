# Workflow composer

A single-page tool that lists every Claude Code skill, command and agent you have installed and lets you chain them into a workflow with gates between steps. A route diagram shows the chain as track sections and signals; a chain check marks each step red (will fail), amber (risky) or green, and says why:

- an input that no earlier step produces and nobody hands in,
- an output nothing checks before a later step publishes it,
- a write to an outside system (GitHub, Jira, a database…) with no human gate in front of it.

It exports the workflow as a **run prompt** to paste into a Claude Code session, a **GitHub Actions workflow** (jobs split at human gates, an approval environment, dry-run and unattended inputs, optional webhook notification), a one-line command that opens that workflow as a PR, or **JSON** for import.

![Adding steps turns the chain check red, then amber, then green; the workflow is then exported as GitHub Actions](docs/demo.gif)

**Demo:** https://naelmarwan1.github.io/workflow-composer/ (built from the test fixture, a made-up set of plugins, on every push to `main` by `.github/workflows/pages.yml`).

## Build

```bash
npx claude-workflow-composer      # builds ~/.claude/workflow-composer.html and opens it
```

From a clone, `node cli.mjs` does the same. Node 18.3+, no dependencies.

It reads `~/.claude/plugins/installed_plugins.json` (every installed plugin's `skills/`, `commands/` and `agents/`), your own `~/.claude/skills` and `~/.claude/agents`, and the bundled `composer.config.json`. Plugins set to `false` under `enabledPlugins` in `~/.claude/settings.json` are skipped. With `gh` logged in it also lists the repos you can push to, for the PR command.

| Flag | Default |
|---|---|
| `--claude-dir DIR` | `~/.claude` |
| `--config FILE` | the bundled `composer.config.json` |
| `--local FILE` or `--no-local` | `~/.claude/composer.local.json`, when it exists |
| `--out FILE` | `~/.claude/workflow-composer.html` |
| `--repos a/b,c/d` or `--no-repos` | ask `gh` for your own and your orgs' repos |
| `--gh-user login,login` or `--gh-user all` | the active `gh` login only; name others you are logged in to (`gh auth login`), or `all` |
| `--open` or `--no-open` | open the page when run in a terminal |

The page is one self-contained file with no external requests; state is kept in `localStorage`.

## Config: `composer.config.json`

Only skills with a **contract** get their inputs and outputs checked; others show grey. A skill can declare its own contract in its frontmatter (see below); otherwise contracts are hand-written from each `SKILL.md` in the config, keyed `plugin:name` (`user:name` for `~/.claude/skills`). Contracts for skills you have not installed are dropped at build time, and a template shows only when everything it uses is installed.

| Key | What it holds |
|---|---|
| `types` | values that flow between steps: `label`, `match` (JS regex that finds it in a step's arguments), `start` (can be handed in at the start), `qualifier` |
| `systems` | outward systems a skill writes to: `label`, `notify` (a message-only write is a warning, not a blocker), `secrets` and `setup` lines for the Actions export |
| `needs` | what the machine running a step needs: `label`, `network` (a GitHub-hosted runner can't reach it), `secrets`, `setup` |
| `contracts` | `in` (alternative input groups), `out` (`type`, `type?` may produce none, `type:--flag` only with a flag), `writes` (`system` or `system:--flag`), `own_gate` (the skill asks for approval itself; listed flags skip it), `needs`, `sig` (see below) |
| `writes_only` | skills checked only for what they write |
| `templates` | starter workflows: `k`, `title`, `blurb`, `wf` (name, goal, trigger, inputs, steps with optional gates) |

`--dry-run` and `--no-post` in a step's arguments suppress its writes. The shipped config covers a few public plugins (addyosmani/agent-skills, the official atlassian plugin, phuryn/pm-skills, openai/codex-plugin-cc).

### Contracts in the skill itself

If you write a skill, put its contract in the `SKILL.md` frontmatter (or a command's or agent's), so it changes in the same edit as the skill:

```yaml
---
name: ship-ticket
description: Ship a ticket as a pull request.
contract:
  in: [[issue_key, env], [text]]
  out: [pr_number, plan?]
  writes: [github]
---
```

The keys are the ones in the `contracts` row above, with lists written in brackets. `{in: [[text]], out: [plan]}` on one line works too. A contract with only `writes` counts as `writes_only`. Claude Code ignores the key.

Precedence, last wins: `--config`, then the skill's own contract, then `composer.local.json`, where `null` removes it. A skill's contract that uses a type, system or need the config doesn't define is skipped with a warning, and the build goes on. The build log counts how many contracts came from the skills.

### When a skill changes

A contract is a snapshot of what its skill took in and produced when you wrote it. To find out when a skill has changed since, give the contract a `sig`: the first 8 characters of the skill file's sha256.

```bash
shasum -a 256 ~/.claude/plugins/cache/<market>/<plugin>/<version>/skills/<name>/SKILL.md | cut -c1-8
```

```json
"my-plugin:ship-ticket": {"in": [["ticket"]], "out": ["pr_number"], "sig": "3f9a1c07"}
```

If the skill file no longer matches, the build lists the contract with its new sig, and every step that uses the skill turns amber with the same note, so a workflow that was green stops looking green. Check the contract against the new `SKILL.md`, fix `in` and `out` if they changed, then update `sig`. Any edit to the file counts as a change, even a typo fix. Contracts without `sig` are not checked. A skill's own frontmatter contract needs no `sig`: it changes with the skill. Rebuild after `/plugin update` to pick up changes.

## Your own contracts: `composer.local.json`

Put your own contracts, types, systems and templates in `~/.claude/composer.local.json` (or pass `--local FILE`). It survives package updates, and it is layered on top of `composer.config.json` at build time:

- An entry replaces the default entry with the same key; `null` removes it.
- A skill you put in `contracts` leaves `writes_only`, and the other way round.
- A template replaces the one with the same `k`; `{"k": "...", "remove": true}` removes it; a new `k` is added.

```json
{
  "types": {"ticket": {"label": "ticket key", "match": "\\bTCK-\\d+\\b", "start": true}},
  "contracts": {
    "my-plugin:ship-ticket": {"in": [["ticket"]], "out": ["pr_number"], "writes": ["github"]},
    "codex:adversarial-review": null
  },
  "templates": [{"k": "bug-fix", "remove": true}]
}
```

The merged result is validated as one config; an error names both files. Use `--no-local` to build without it.

## Tests

```bash
npm test
```

Builds the page from `tests/fixture/` (a fake `~/.claude` and its own config), then runs `tests/ui-tests.js` in headless Chrome at 1280, 768 and 360px and in the dark theme. It also builds the default config against the fixture, so a config error fails the run, and checks the overlay merge with `tests/fixture/local.json` and the `--gh-user` lookup against a fake `gh`. Your own `~/.claude` is never read by the tests. Set `CHROME` to use another Chrome binary.

## Design

`DESIGN.md` records the visual system (a signal-box interlocking panel). The display face, Barlow Semi Condensed 600, is under the SIL Open Font License 1.1 and is inlined into the page at build time.

## License

MIT, see `LICENSE`. The bundled font in `fonts/` keeps its own SIL Open Font License 1.1.
