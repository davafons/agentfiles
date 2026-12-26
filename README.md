# agentfiles

The setup of every coding agent on David's machines: one set of rules, the skills, the settings of
Claude Code, Codex and Yuke, the MCP servers, and the tools that install and check them. The rest
of the machine is in [dotfiles](https://github.com/davafons/dotfiles).

## Install

```sh
git clone git@github.com:davafons/agentfiles ~/workspace/agentfiles
cd ~/workspace/agentfiles
jj git init --colocate
make deps       # the Homebrew tools in the Brewfile (Mac)
make install    # link this machine's profile into the home folder
make sync       # install the skill the wariwari CLI ships
make doctor     # name everything still missing or different
```

`make install` links each file of the profile and removes the links to files the repository no
longer has. It never replaces a file or a link that isn't its own: it names it and goes on.
`make check` runs the tests and lints.

## Dependencies

`make doctor` checks each of these for the parts the profile installs, and prints how to install a
missing one. The list lives in `DEPENDENCIES` in `bin/agentfiles`.

| Part | Needs | From |
|---|---|---|
| claude | `claude`, `jq` | Claude Code's installer; Brewfile |
| codex | `codex` | Codex's installer |
| yuke | `yuke` | `bash tools/install.sh` in `~/workspace/yuke` |
| skills | `jj` | Brewfile |
| skills | `wariwari` | `~/workspace/wariwari-cli` |
| mcp | `npx`, `uvx` | Brewfile (`node`, `uv`) |
| mcp | `mcporter` | `npm install -g --prefix ~/.local mcporter` |
| mcp | `mcp-victoriametrics`, `mcp-victorialogs` | `go install` from VictoriaMetrics, into `~/.local/bin` |
| bin | `node`, `npm` | Brewfile |

`make doctor` also checks:

- **MCP credentials:** each launcher's credential, as [MCP servers](#mcp-servers) describes.
- **Browser,** on a Mac: the `browser` skill drives Brave through the Playwright extension. Install Brave
  (in the Brewfile) and the extension, then put the token from the extension's status page in
  `~/.config/playwright-cli/env` as `PLAYWRIGHT_MCP_EXTENSION_TOKEN=...`. On first use,
  `playwright-cli` installs its pinned Playwright into `~/.local/share/playwright-cli`.

`make doctor` can't check the Mobbin login: run `mcporter auth mobbin` once.

The `browser` skill and `playwright-cli` work only on a Mac.

## Layout

| Folder | Installs to | What it is |
|---|---|---|
| `rules/AGENTS.md` | `~/.agents/AGENTS.md`, `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`, `~/.gemini/AGENTS.md` | Shared rules for Yuke, Claude Code, Codex, and Antigravity CLI |
| `skills/` | `~/.agents/skills/`, `~/.claude/skills/` | The skills, one folder each |
| `claude/` | `~/.claude/` | Claude Code `settings.json` and the status line |
| `codex/config.toml` | not linked | The Codex settings this repository owns; `make doctor` compares them with `~/.codex/config.toml`, which Codex rewrites |
| `yuke/` | `~/.config/yuke/` | Yuke's plugins, providers, system prompt and local plugins |
| `mcp/` | `~/.mcporter/mcporter.json`, `~/bin/` | The MCP servers, the launchers that start them, and `mcp-credential`, which reads a launcher's credential |
| `bin/` | `~/bin/` | `agentfiles`, `ccusage` and `playwright-cli` |
| `tests/` | not linked | `make check` |

The profile picks the folders a machine installs. The profiles are in `bin/agentfiles`:

| Profile | Machine | Installs |
|---|---|---|
| `mb` | Personal Mac | rules, skills, claude, codex, yuke, mcp, bin |
| `omen` | Linux workstation | rules, skills, claude, codex, mcp, bin |
| `tower` | Linux server | rules, skills, claude, codex, mcp, bin |
| `work` | Work Mac | bin |

## What a session loads

Every model call reads the whole context again, so what loads at the start is paid for on every
call. A new Claude Code session starts at about 16k tokens.

| What | Loads | Cost |
|---|---|---|
| `rules/AGENTS.md` | Always, in Claude Code, Codex and Yuke | About 900 tokens |
| Skill names and descriptions | Always; the body only when the skill is used | About 50 tokens a skill |
| Claude Code plugins | Their skills and agents are listed, like skills | See below |
| MCP servers | Never: agents reach them through the `mcporter` skill when needed | None |
| claude.ai connectors and synced skills | Never: `settings.json` turns them off | None |

To use the claude.ai connectors in one project, set `"disableClaudeAiConnectors": false` in its
`.claude/settings.local.json`.

## Skills

Each skill loads when the task matches its description, or with `/name` in Claude Code and
`$name` in Yuke.

| Skill | What it does | Loads when |
|---|---|---|
| `browser` | Drives David's Brave through `playwright-cli`, one background tab group per agent, and has the rules for web research | A task needs a real browser, or research that search alone can't settle |
| `grill-with-docs` | Stress-tests a design in rounds and records agreed terms and architectural decisions | A user asks to be grilled on a plan |
| `implement-spec` | Works a spec's ticket dependencies and verifies the integrated result | A user asks to carry out a whole approved spec |
| `mcporter` | Lists the MCP servers below and how to call each through the `mcporter` CLI | A task needs monitoring, logs, bookmarks, analytics, Search Console or app-design screens |
| `retro` | Reviews a coding run and proposes evidence-backed changes to its checks, tooling or instructions | A user asks for a retro, or a build explicitly includes one |
| `to-spec` | Turns agreed behavior and acceptance checks into a shared spec or Vostro parent issue | A user asks for a spec or a parent issue for a multi-ticket build |
| `to-tickets` | Turns an agreed plan into verifiable tickets and records prerequisites in Vostro or the project's tracker | A user asks for a ticket breakdown or to publish it |
| `version-control` | The jj workflow: a task workspace off `main`, splitting changes into commits, rebasing, landing, pushing through bookmarks, recovering with the op log | Before history changes, landing, pushing or cleanup, and when asked to split changes |
| `painted-art` | The recipe behind Shirabe's oil-painting hero: Codex image-generation prompts, chroma keying to transparency, CSS animation, the phone crop and AVIF/WebP export | Generated raster art for a web page: heroes, footers, illustrations, OG images |
| `write-copy` | Applies David's voice guide, checker and editorial review in English, Japanese and Spain Spanish | Writing or reviewing marketing and editorial copy, from store subtitles and search snippets to articles |
| `write-microcopy` | Checks UI wording against what the product does and uses the same voice guide | Building or reviewing screens, forms, dialogs, errors and other in-product guidance |

Choose by purpose, even within a single screen. On a pricing page, use `write-copy` for the
plan benefits and `write-microcopy` for the checkout button and the line explaining when billing starts.

`make sync` installs the skill the `wariwari` CLI ships into `~/.agents/skills`.

Other tools install their own skills next to these, and `make install` leaves them alone:
`rex` and `vostro` (their CLIs), `yuke` (the Yuke install), `cap` and `cap-demo` (Cap),
`fframes-video` (the `skills` CLI, which keeps `~/.agents/.skill-lock.json`) and `humanizer` (a Git
clone in `~/.agents/skills`).

To add a skill, make `skills/<name>/SKILL.md` and run `make install`.

### Example workflow

Suppose Ezu's CI needs to distinguish a changed screen from a broken mapping run.

1. `grill-with-docs` settles what CI should report in each case and who can approve a new baseline.
2. `to-spec` records the expected exit codes on a Vostro parent. A clean fixture returns `0`, a deliberate UI change returns `1`, and a broken flow returns `2` while preserving the last map.
3. `to-tickets` stages two children. The first classifies the checker result. The second uses that classification to choose the right artifact and message in CI.
4. `implement-spec` verifies the first child before starting the second, then runs all three scenarios through the integrated change.
5. `retro` uses the run evidence to propose a fix if the worker repeated a mistake. For example, a regression check could catch a runner that treats exit `2` as screen drift.

## MCP servers

The servers are in [`mcp/mcporter.json`](mcp/mcporter.json). No harness registers them, because a
registered server's tool definitions would load into every session: the `mcporter` skill calls
them with the `mcporter` CLI when a task needs one (`mcporter list <server>` shows its tools).
`make doctor` fails when a server is also registered in Codex or Claude Code, or when a secret is
written into the manifest.

| Server | For | Started by | Credential |
|---|---|---|---|
| `grafana` | Dashboards, Prometheus, Loki, alerts, incidents | `mcp/grafana-mcp` (`mcp-grafana`) | `GRAFANA_SERVICE_ACCOUNT_TOKEN` or `mcp-credential grafana` |
| `victoriametrics` | Metrics, MetricsQL | `mcp-victoriametrics` | None (`monitoring:8428`) |
| `victorialogs` | Logs, LogsQL | `mcp-victorialogs` | None (`monitoring:9428`) |
| `karakeep` | Saved bookmarks at `board.davafons.cc` | `mcp/karakeep-mcp` (`@karakeep/mcp`) | `KARAKEEP_API_KEY` or `mcp-credential karakeep` |
| `mobbin` | App design screens | Remote, `api.mobbin.com/mcp` | `mcporter auth mobbin` once |
| `umami` | Traffic of LOST COORDS' static sites | `mcp/umami-mcp` (`@umami/mcp`) | `UMAMI_API_TOKEN` or `mcp-credential umami` |
| `posthog` | Product analytics of LOST COORDS' apps, read-only | `mcp/posthog-mcp` (`mcp-remote`) | `POSTHOG_API_KEY` or `mcp-credential posthog` |
| `gsc` | Google Search Console for David's sites | `mcp/gsc-mcp` (`mcp-search-console`) | OAuth client in `~/.config/gsc/client_secrets.json` |
| `bing-webmaster` | Bing Webmaster Tools for wariwari.jp | `mcp/bing-webmaster-mcp` (`mcp-server-bwt`) | `BING_WEBMASTER_API_KEY` or `mcp-credential bing-webmaster` |

`mcp-credential <name>` reads `~/.config/<name>/api-key` (under `$XDG_CONFIG_HOME` when set), and
refuses it unless only its owner can read it: `chmod 600`. Without the file, on a Mac it reads the
Keychain item `com.davafons.codex.mcp-<name>`, which `security add-generic-password -a "$USER" -s
com.davafons.codex.mcp-<name> -w` saves. A launcher's environment variable, when set, comes first.

To add a server, put it in `mcp/mcporter.json` and add a row to the `mcporter` skill.

## Claude Code

[`claude/settings.json`](claude/settings.json):

- runs without permission prompts and with no attribution in commits or pull requests;
- turns off claude.ai connectors and synced claude.ai skills;
- runs subagents without an explicit model on Sonnet;
- runs Opus 5.5 at high effort (its default is medium);
- leaves compaction at the default, which compacts a 1M-window model near 400k tokens, the same
  point as Yuke;
- reports each new session to Rex, and shows the model, folder, jj change, context and limits in
  the status line ([`claude/statusline.sh`](claude/statusline.sh)).

Plugins from the official marketplace: `frontend-design` (its skill), `security-guidance` (a hook
that warns about risky edits), and `ruby-lsp` and `swift-lsp` (code intelligence for the Rails and
Swift projects).

## Codex

[`codex/config.toml`](codex/config.toml) holds the model (`gpt-6.2-sol`, medium effort), no
approvals and no sandbox, and hooks. Codex reads the skills from
`~/.agents/skills` and the rules from `~/.codex/AGENTS.md`.

## Yuke

`~/workspace/yuke` builds the installed Yuke. [`yuke/config.json`](yuke/config.json) lists its
plugins, and `plugins.lock` pins the Git ones; after changing the lock, run
`yuke plugin sync --locked`.

| Plugin | From | Does |
|---|---|---|
| `profile-prompt` | `yuke/plugins` | Loads [`yuke/SYSTEM.md`](yuke/SYSTEM.md) and provides the on-demand `model_catalog` tool |
| `dashboard` | `yuke/plugins` | The start screen and its one-key menu |
| `models` | `yuke/plugins` | `/model` or `ctrl+k m`: favorites, recent models, and numbered picks |
| `questions` | `yuke/plugins` | Questions from the agent that wait for `/questions` |
| `speed` | `yuke/plugins` | Output tokens per second in the status bar |
| `shell` | `yuke/plugins` | `!command` runs a command and saves its output without a model turn |
| `vim`, `btw`, `subagents`, `titles`, `mailbox`, `skills`, `rex`, solarized theme | lostcoords/yuke-plugins | Vim keys, side questions, subagents, session titles, messages between sessions, `$skill`, Rex panes |
| `web`, `handoff` | xyaman/dotfiles | Web search and fetch, session handoff |
| `usage` | davafons/xyaman-dotfiles | `/usage`, with Codex credit balances |
| `vostro` | lostcoords/vostro | Issues and memory |

In `/model`, press `ctrl+f` to pin or unpin the highlighted model. Press `1`–`9` to pick a
numbered row, or type to search and press Enter. Press Esc from reasoning to return to your
search. `/models` also opens this picker. Use `/model-default` to set the default for new chats
with the built-in picker.

[`yuke/providers.json`](yuke/providers.json) has two providers: `claude-bridge` (Opus, Sonnet,
Haiku and Fable through the Claude Bridge app on `127.0.0.1:4123`) and `openai-codex`. The models whose native
windows exceed 444,445 tokens use `limits.contextWindow` to set that budget in Yuke. Bundled
compaction reserves 10% of that window and summarizes just above 400,000 tokens. This keeps
long sessions from reading the full native window on each call.

[`yuke/SYSTEM.md`](yuke/SYSTEM.md) assigns work by scope, how easily it can be verified, and
the consequences of an error. The starting policy keeps one owner, delegates substantial
read-only scouting to fast models, and uses an independent frontier review for high-risk
changes when available. It follows the role-based approach in
[Poteto's P-Stack](https://github.com/cursor/plugins/blob/main/pstack/README.md) and the
bounded delegation guidance in [Osmani's CodeCon talk](https://talks.addy.ie/oreilly-codecon-march-2026/).

`model_catalog` shows ready model IDs, supported input types and tools, reasoning levels, and guidance
for the models in this workflow. `/subagents:models` controls which model and effort combinations Yuke
can actually delegate to. Ask Yuke to choose a suitable delegate by role when the task benefits from one.
On the personal Mac, Yuke remembers Sol high for the main session, and Sonnet medium is the delegate
fallback. The delegate menu also includes Haiku default and Luna high for scouting, Sol medium for
bounded work, and Opus high and Astra high for harder reasoning. Yuke stores model-menu choices locally.

## Choosing a model

Start with what would make you trust the result. Use the everyday model when you can name the expected
behavior and run a check for it. Use a stronger model when the cause is unclear or an error could slip
through the checks. For example, a small parser fix with a failing test is a good everyday-model task.
A migration that must preserve old data deserves a stronger owner and an independent review.

The [shared rules](rules/AGENTS.md) tell agents to bring up model choice when it would materially help.
A useful nudge sounds like “Sonnet is enough while this stays in the parser and the regression test
covers it. I’d switch to Opus if the failure turns out to involve the caller’s state.” The same rule
applies in [Antigravity CLI](https://antigravity.google/docs/rules/), Claude Code, Codex, and Yuke.

## Tools

| Tool | Does |
|---|---|
| `agentfiles` | `install`, `check`, `sync` and `status`; the Makefile calls it |
| `ccusage` | Upstream usage reports with a local Yuke data adapter |
| `playwright-cli` | Drives Brave through the Playwright extension, one background tab group per agent; the `browser` skill uses it |

`ccusage daily --last 30 --by-agent --breakdown --json --timezone UTC` exports daily usage
for native sources and direct Yuke model calls. The launcher runs a pinned upstream release
and exposes direct Yuke usage as a named `yuke` store. Claude Code and Yuke's Claude Bridge
share Claude transcript accounting. The launcher includes the bridge's usage archive when
present so ccusage can deduplicate by request identity. Bridge history lost before archiving
is unresolved. Usage-based dollar estimates use API rates. CodexBar is an optional macOS
view for provider quotas and supported native history, with separate data collection.
