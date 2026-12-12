# Working on agentfiles

This repository is the only home of agent configuration. Shell, editor, terminal and other machine
settings belong in `~/dotfiles`; nothing here depends on dotfiles, and dotfiles holds no agent
configuration.

- `agents/.agents/AGENTS.md` loads into every session of every agent, on every call. Add a line
  only when it applies to all work; put the rest in a skill or a repository's own `AGENTS.md`.
- A new personal skill goes in `agents/.agents/personal/skills/<name>/` and in `personal_skills`
  of `bin/bin/agent-skills`. Mark one the user loads by name with `disable-model-invocation: true`.
- Don't edit `agents/.agents/davstack/` by hand where `davstack-sync` owns it; local edits survive
  a sync only when upstream leaves the same lines alone.
- Never commit credentials: `.gitignore` covers keys, `.env` files and local overrides, and
  `make check` tests it.
- Run `make check` before landing. After changing links, run `make install` and `make doctor`
  with the machine's profile.
