# agentfiles

The configuration of every coding agent on David's machines: the shared rules, the skills, the
harness settings of Claude Code, Codex and Yuke, and the tools that link and check them. The rest
of the machine setup is in [dotfiles](https://github.com/davafons/dotfiles).

## Install

```sh
git clone git@github.com:davafons/agentfiles ~/workspace/agentfiles
cd ~/workspace/agentfiles
jj git init --colocate
make plan PROFILE=mb
make install PROFILE=mb
make doctor PROFILE=mb
```

Each machine has a profile in `profiles/`, with the same names as in dotfiles. `make install`
links the profile's packages into the home folder with GNU Stow, links the skills with
`agent-skills`, and sets up the yuke-rust state. `make check` runs the shell checks and the tests.

## Layout

| Package | Links | Holds |
|---|---|---|
| `agents` | `~/.agents/AGENTS.md`, `~/.mcporter` | The rules every agent loads, the skills (`personal/`, `davstack/`), the plugin marketplace and the MCP manifest |
| `claude` | `~/.claude` | Claude Code settings, status line and commands; `CLAUDE.md` links to the shared rules |
| `codex` | `~/.codex` | The shared rules for Codex and the settings agentfiles owns (`agentfiles.toml`) |
| `yuke`, `yuke-rust` | `~/.config/yuke`, `~/.config/yuke-rust` | The Yuke profiles: plugins, providers, the system prompt. See their READMEs |
| `plugins` | `~/plugins` | Local plugins of the `personal` marketplace |
| `bin` | `~/bin` | `agent-skills`, `agent-doctor`, `agent-usage`, `davstack-sync`, `playwright-cli` and the MCP launchers ([Karakeep](bin/KARAKEEP.md)) |
| `hermes` | none | A reference copy of the Hermes settings, which sync from Tower |

`skills/` holds skills that no harness links yet.

## One set of rules

[`agents/.agents/AGENTS.md`](agents/.agents/AGENTS.md) is the one set of rules every agent loads:
`~/.agents/AGENTS.md`, `~/.claude/CLAUDE.md` and `~/.codex/AGENTS.md` all link to it, and Yuke
reads `~/.agents/AGENTS.md`. Every session pays for it on every call, so it holds only what applies
to all work. Guidance that only some tasks need goes in a skill under
`agents/.agents/personal/skills`, listed in `bin/bin/agent-skills`. A skill with
`disable-model-invocation: true` stays out of the prompts of Claude Code and Yuke; load it by name.

## Context and cost

Claude's [settings](claude/.claude/settings.json) keep the startup context small: claude.ai
connectors and synced claude.ai skills are off, subagents without an explicit model run on Sonnet,
Opus compacts at 200k tokens and Fable at 300k. Yuke compacts at 400k
(`bundled.compaction.maxContextTokens` in [its config](yuke/.config/yuke/config.json)). To use the
claude.ai connectors in one project, set `"disableClaudeAiConnectors": false` in its
`.claude/settings.local.json`.

`agent-usage` shows where Claude Code's tokens go, by day, project, model, main session or
subagent, context size and session, priced at API list prices:

```sh
agent-usage --days 3
agent-usage --since 2026-12-09 --by project,session --top 10
```

## davstack

[davstack](agents/.agents/davstack/README.md) is pstack's Claude Code tree with local edits.
`davstack-sync` merges upstream changes; `agent-skills link` installs its skills and agents.
