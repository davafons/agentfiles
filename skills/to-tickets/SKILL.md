---
name: to-tickets
description: Turn an agreed plan, spec, or conversation into independently verifiable implementation tickets with explicit dependencies. Use when the user asks for a ticket breakdown or to publish it to a tracker such as Vostro.
license: MIT
---

# To tickets

Adapted from [Matt Pocock's to-tickets](https://github.com/mattpocock/skills/tree/688f28b1fffc493a91d0d92f4a41ec1a8a853194/skills/engineering/to-tickets).
See [LICENSE](LICENSE).

## Draft the breakdown

1. Read the source plan and any referenced issue or spec. Check what the project already supports and use its glossary and architectural decisions. Surface unresolved product choices before turning them into work.
2. Start with the smallest complete behavior someone can demonstrate through a normal entry point. Add similarly verifiable slices, sized for one focused session. Each ticket gets a short title, the behavior it delivers, observable acceptance criteria, and genuine prerequisites. Order work by those dependencies.
3. For a cross-cutting migration that cannot land as ordinary slices, introduce the new path alongside the old, migrate independently verifiable groups, then remove the old path once the last group is done.
4. Show the numbered breakdown and what blocks each item. Revise any disputed scope or dependencies. Publish when the user has authorized that ticket set. If the request is for a draft, return it in chat.

## Publish to Vostro

Use the installed `vostro` skill and its current CLI help. Prefer Vostro in a linked project unless the user names another tracker. An explicitly selected project can be passed with `--project`. If the project is unknown, keep the draft and ask for the intended project before publishing.

1. Search for matching issues first. When splitting a Vostro spec, reuse matching children and create new children with `--parent <key>`. If an issue outside the spec already owns the same work, include it as an external dependency on the relevant child. Preserve the parent as the spec.
2. Create new tickets with `vostro issue add "<title>" --status backlog --body - --json`. Feed the behavior and Markdown acceptance checklist on stdin. Keep the returned keys with the draft so a partial run can resume without duplicates.
3. Add each prerequisite with `vostro issue block <dependent> --by <prerequisite>`. Verify the direction on the dependent issue. Stage tickets in backlog until the graph is wired so a worker cannot claim a ticket prematurely.
4. Move approved, agent-ready tickets staged by this publication to `todo` with `vostro issue update <key> --status todo`. Include tickets recorded by a previous partial attempt. Preserve the existing state of issues from outside this publication. Use existing project labels when appropriate. `vostro next` lists only runnable `todo` issues and advances as prerequisites complete. Return the ticket keys and links, including any entries still in backlog after a partial run.

For another tracker, follow that project's workflow and use native dependency links when available.
