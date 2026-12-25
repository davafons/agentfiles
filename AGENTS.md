# Working on agentfiles

This repository is the only home of agent configuration; dotfiles holds the rest of the machine.
The README is the map of what is here and what each session loads: keep its tables in step when
you add, rename or remove a skill, server, plugin or setting.

- `rules/AGENTS.md` loads into every session of every agent, on every call. Keep it short and
  plain: add a line only when it applies to all work and the model wouldn't do it anyway, and put
  the rest in a skill or in a repository's own `AGENTS.md`. Write rules as plain statements with
  their reason; no capitals or "MUST" for emphasis.
- A skill is `skills/<name>/SKILL.md`. Its description decides when it loads and is listed in
  every session, so say in one or two sentences what it is for and when to use it. One skill per
  job. Check the owning project's skills first and extend the existing skill in place.
  Shared artwork workflows live in `lostcoords-design/.agents/skills/`.
- Every MCP server goes in `mcp/mcporter.json`, with a launcher in `mcp/` when it needs a
  credential, and is reached through the `mcporter` skill. Don't register servers in a harness:
  their tool definitions would load into every session. A launcher reads its credential through
  `mcp/mcp-credential` (a mode 600 file, or the Keychain on a Mac), never from this repository.
- Prefer a harness default to a setting that restates it, and remove a setting the harness
  ignores or deprecates.
- `bin/agentfiles` holds the profiles and what each folder links to. Run `make check`, then
  `make install` and `make doctor` after changing what is linked.
