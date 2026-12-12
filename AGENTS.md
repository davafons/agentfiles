# Working on agentfiles

This repository is the only home of agent configuration; dotfiles holds the rest of the machine.
The README is the map of what is here and what each session loads: keep its tables in step when
you add, rename or remove a skill, server, plugin or setting.

- `rules/AGENTS.md` loads into every session of every agent, on every call. Add a line only when
  it applies to all work; put the rest in a skill or in a repository's own `AGENTS.md`.
- A skill is `skills/<name>/SKILL.md`. Its description decides when it loads, so say what it is
  for and when to use it, in one or two sentences.
- An MCP server goes in `mcp/mcporter.json`, with a launcher in `mcp/` when it needs a credential.
  Read credentials from the Keychain or a file outside the repository, never write them here.
- `bin/agentfiles` holds the profiles and what each folder links to. Run `make check`, then
  `make install` and `make doctor` after changing what is linked.
