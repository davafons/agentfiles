# agentfiles

The setup of every coding agent on David's machines: one set of rules, the skills, the settings of
Claude Code, Codex and Yuke, the MCP servers, and the tools that install and check them. The rest
of the machine is in [dotfiles](https://github.com/davafons/dotfiles).

## Install

```sh
git clone git@github.com:davafons/agentfiles ~/workspace/agentfiles
cd ~/workspace/agentfiles
jj git init --colocate
make install    # link this machine's profile into the home folder
make sync       # install the skills that hey, fizzy and wariwari ship
make doctor     # report anything that differs from the repository
```

`make install` links each file of the profile and removes the links to files the repository no
longer has. It never replaces a file or a link that isn't its own: it names it and goes on.
`make check` runs the tests and lints.

## Layout

| Folder | Installs to | What it is |
|---|---|---|
| `rules/AGENTS.md` | `~/.agents/AGENTS.md`, `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md` | The rules every agent loads in every session |
| `skills/` | `~/.agents/skills/`, `~/.claude/skills/` | The skills, one folder each |
| `claude/` | `~/.claude/` | Claude Code `settings.json` and the status line |
| `codex/config.toml` | not linked | The Codex settings this repository owns; `make doctor` compares them with `~/.codex/config.toml`, which Codex rewrites |
| `yuke/` | `~/.config/yuke/` | Yuke's plugins, providers, system prompt and local plugins |
| `mcp/` | `~/.mcporter/mcporter.json`, `~/bin/` | The MCP servers and the launchers that start them with their credentials |
| `bin/` | `~/bin/` | `agentfiles`, `agent-usage` and `playwright-cli` |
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

| Skill | Use it for |
|---|---|
| `browser` | Research the web and drive websites in David's Brave, through `playwright-cli` |
| `calendar` | Appointments, time blocks and routines in Google Calendar |
| `mail` | Mail and drafts in Zoho Mail, through the himalaya CLI |
| `mcporter` | Reach the MCP servers below on demand |
| `notes` | Find, read and write Obsidian notes |
| `tasks` | Tasks as `#task` lines in the Obsidian vault |
| `painted-art` | Hand-painted-looking web art made with Codex image generation, keyed and exported for the web |
| `perf-pass` | Make a Rails, Hotwire and lostcoords-ui app faster, with the measuring scripts |
| `product-research` | Competitors, search demand, name and domain for a new product idea |
| `redesign` | Redesign a web product: references, three HTML mockups, then a staged build |
| `write-copy` | Write or review copy in English, Japanese or Spanish so it doesn't read as AI-written |
| `version-control` | The jj and Git workflow: task workspaces, landing on main, pushing, recovery |
| `split-revset` | Split the jj working copy into commits grouped by feature |

`make sync` adds the skills that these CLIs ship, into `~/.agents/skills` only:

| Skill | From | Loads |
|---|---|---|
| `hey` | the `hey` CLI | Only on request; `mail` covers mail |
| `fizzy` | the `fizzy` CLI | Only on request; `tasks` covers tasks |
| `wariwari` | the `wariwari` CLI | When the task matches |

Other tools install their own skills next to these, and `make install` leaves them alone:
`rex` and `vostro` (their CLIs), `yuke` (the Yuke install), `cap` and `cap-demo` (Cap),
`fframes-video` (the `skills` CLI, which keeps `~/.agents/.skill-lock.json`) and `humanizer` (a Git
clone in `~/.agents/skills`).

To add a skill, make `skills/<name>/SKILL.md` and run `make install`.

## MCP servers

The servers are in [`mcp/mcporter.json`](mcp/mcporter.json). No harness registers them, so none
of their tool definitions load into a session: the `mcporter` skill calls them with the
`mcporter` CLI when a task needs one (`mcporter list <server>` shows its tools).
`make doctor` fails when a server is also registered in Codex or Claude Code, or when a secret is
written into the manifest.

| Server | For | Started by | Credential |
|---|---|---|---|
| `grafana` | Dashboards, Prometheus, Loki, alerts, incidents | `mcp/grafana-mcp` (`mcp-grafana`) | Keychain `com.davafons.codex.mcp-grafana` |
| `victoriametrics` | Metrics, MetricsQL | `mcp-victoriametrics` | None (`monitoring:8428`) |
| `victorialogs` | Logs, LogsQL | `mcp-victorialogs` | None (`monitoring:9428`) |
| `karakeep` | Saved bookmarks at `board.davafons.cc` | `mcp/karakeep-mcp` (`@karakeep/mcp`) | `KARAKEEP_API_KEY`, then `~/.config/karakeep/api-key`, then Keychain `com.davafons.codex.mcp-karakeep` |
| `mobbin` | App design screens | Remote, `api.mobbin.com/mcp` | `mcporter auth mobbin` once |
| `umami` | Traffic of LOST COORDS' static sites | `mcp/umami-mcp` (`@umami/mcp`) | Keychain `com.davafons.codex.mcp-umami` |
| `posthog` | Product analytics of LOST COORDS' apps, read-only | `mcp/posthog-mcp` (`mcp-remote`) | Keychain `com.davafons.codex.mcp-posthog` |
| `gsc` | Google Search Console for David's sites | `mcp/gsc-mcp` (`mcp-search-console`) | OAuth client in `~/.config/gsc/client_secrets.json` |
| `bing-webmaster` | Bing Webmaster Tools for wariwari.jp | `mcp/bing-webmaster-mcp` (`mcp-server-bwt`) | Keychain `com.davafons.codex.mcp-bing-webmaster` |

Save a Keychain item with `security add-generic-password -a "$USER" -s <item> -w`. On Linux, save
the Karakeep key to `~/.config/karakeep/api-key` with mode 600.

Codex also connects natively to the servers in [`codex/config.toml`](codex/config.toml):
OpenAI's developer docs, Blender, FreeCAD and Xcode.

## Claude Code

[`claude/settings.json`](claude/settings.json):

- runs without permission prompts and with no attribution in commits or pull requests;
- turns off claude.ai connectors and synced claude.ai skills;
- runs subagents without an explicit model on Sonnet;
- compacts Opus 5.5 at 200k tokens and Fable 5.2 at 300k;
- reports each new session to Rex, and shows the model, folder, jj change, context and limits in
  the status line ([`claude/statusline.sh`](claude/statusline.sh)).

Plugins from the official marketplace: `frontend-design`, `code-simplifier`, `security-guidance`,
`claude-md-management`, `claude-code-setup`, `ruby-lsp` and `swift-lsp`.

## Codex

[`codex/config.toml`](codex/config.toml) holds the model (`gpt-6.3-astra`, medium effort), no
approvals and no sandbox, hooks, and the native MCP servers. Codex reads the skills from
`~/.agents/skills` and the rules from `~/.codex/AGENTS.md`.

## Yuke

`~/workspace/yuke` builds the installed Yuke. [`yuke/config.json`](yuke/config.json) lists its
plugins, and `plugins.lock` pins the Git ones; after changing the lock, run
`yuke plugin sync --locked`.

| Plugin | From | Does |
|---|---|---|
| `profile-prompt` | `yuke/plugins` | Replaces the base prompt with [`yuke/SYSTEM.md`](yuke/SYSTEM.md) |
| `dashboard` | `yuke/plugins` | The start screen and its one-key menu |
| `questions` | `yuke/plugins` | Questions from the agent that wait for `/questions` |
| `speed` | `yuke/plugins` | Output tokens per second in the status bar |
| `shell` | `yuke/plugins` | `!command` runs a command and saves its output without a model turn |
| `vim`, `btw`, `subagents`, `titles`, `mailbox`, `skills`, `rex`, solarized theme | lostcoords/yuke-plugins | Vim keys, side questions, subagents, session titles, messages between sessions, `$skill`, Rex panes |
| `web`, `handoff` | xyaman/dotfiles | Web search and fetch, session handoff |
| `usage` | davafons/xyaman-dotfiles | `/usage`, with Codex credit balances |
| `vostro` | lostcoords/vostro | Issues and memory |

[`yuke/providers.json`](yuke/providers.json) has two providers: `claude-bridge` (Opus, Sonnet,
Haiku and Fable through the Claude Bridge app on `127.0.0.1:4123`) and `openai-codex`. Yuke
compacts at 400k tokens (`bundled.compaction.maxContextTokens`): the bridge models have a 1M
window, and each call reads the whole context again.

## Tools

| Tool | Does |
|---|---|
| `agentfiles` | `install`, `check`, `sync` and `status`; the Makefile calls it |
| `agent-usage` | Where Claude Code's tokens go, by day, project, model, subagent, context size or session, at API prices: `agent-usage --days 3 --by project,session` |
| `playwright-cli` | Drives Brave through the Playwright extension, one background tab group per agent; the `browser` skill uses it |
