---
name: retro
description: Review a completed or stalled coding run and propose evidence-backed improvements to its tools, checks, or instructions. Use when the user asks for a retrospective or when a build explicitly includes a retro.
license: MIT
---

# Retro

Adapted from [Matt Pocock's retro](https://github.com/mattpocock/skills/tree/688f28b1fffc493a91d0d92f4a41ec1a8a853194/skills/engineering/retro).
See [LICENSE](LICENSE).

## Review the run

1. Use the requested session or spec. Default to the current session while its evidence is available. Read the relevant ticket notes, commands, test results, and review findings. Identify where a wrong decision, unnecessary retry, or missed check affected the result.
2. Check what the project already provides. A check that was skipped, an unclear instruction, and a missing capability need different fixes. Identify the first point where better evidence or a different tool would have changed the outcome.
3. Present the strongest candidates first. For each, give the observed failure, the smallest proposed change, its destination, and the scenario that would show it works. If the run supports no durable improvement, report that.

## Route the finding

- Record run evidence and authorized follow-ups in the Vostro spec or ticket. A follow-up that needs its own implementation and acceptance criteria can be a linked issue.
- Put a project invariant into its existing tests, checks, or CI. Put a project-specific convention that needs judgment into its docs and link it from agent instructions when workers need help finding it.
- Put a reusable workflow change into the relevant Agentfiles skill. Change always-loaded rules only when the finding applies across projects and needs to steer every session.

Use the current session for a manual retro, or the recorded evidence if the build explicitly requested one at completion or after a stall. A retro produces proposals. Apply changes when authorized and replay both the failure and a neighboring case before reporting the improvement as verified.
