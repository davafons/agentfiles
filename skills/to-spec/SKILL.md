---
name: to-spec
description: Turn an agreed feature discussion into a shared implementation spec with user scenarios, decisions, and acceptance checks. Use when the user asks for a spec or a parent issue for a build that will span several tickets or sessions.
license: MIT
---

# To spec

Adapted from [Matt Pocock's to-spec](https://github.com/mattpocock/skills/tree/688f28b1fffc493a91d0d92f4a41ec1a8a853194/skills/engineering/to-spec).
See [LICENSE](LICENSE).

## Write the shared spec

Use the agreed conversation, relevant code, and existing project vocabulary and decisions. Resolve factual gaps by checking the repo. If an open product choice would materially change the behavior, surface it before publishing. Use `grill-with-docs` if the user wants to explore that choice.

- **Problem and outcome** describe who needs the change, what they can do when it ships, and the scope boundary.
- **User scenarios** cover the main journeys and the expected results for important failure or recovery cases.
- **Decisions and constraints** record the agreed interfaces, compatibility needs, behavior, and trade-offs that the child tickets must share.
- **Acceptance checks** show how to verify the whole outcome. Prefer existing entry points such as the CLI, a browser flow, or a public API. Name the fixture or setup, the action, and the expected result.
- **Open decisions** identify any remaining product or testing choice and the scenario it affects.

Preserve the level of detail a fresh worker needs to understand the goal. If the user asks for a draft, return the spec without sending it to a tracker.

## Publish the parent issue

Use the installed `vostro` skill and current CLI help. Prefer Vostro in a linked project unless the user names another tracker. Use `--project` for an explicitly selected project.

When publication is authorized, use the issue the user named or search for a matching one. Reuse an existing spec when it already covers the work. Preserve its agreed scope and notes if updating it. For a new spec, run `vostro issue add "<title>" --status backlog --body - --json` with the spec on stdin. Keep the parent in backlog while it serves as the shared spec so `vostro next` offers the runnable child tickets. Return its key and link for `to-tickets`.

If the project is unknown, keep the draft and ask which project should receive it. For another tracker, follow that project's publishing workflow.
