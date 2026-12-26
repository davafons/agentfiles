---
name: implement-spec
description: Implement an approved spec across its dependency-linked tickets, verify the integrated result, and record completion. Use when the user asks to run the whole spec or its ticket graph.
license: MIT
---

# Implement spec

Adapted from [Matt Pocock's implement-spec](https://github.com/mattpocock/skills/tree/688f28b1fffc493a91d0d92f4a41ec1a8a853194/skills/engineering/implement-spec).
See [LICENSE](LICENSE).

## Set up the run

1. Read the approved spec and the agreed ticket set. In Vostro, use `vostro issue show <spec> --json` for the parent and `vostro issue list --archived --json` in its project to find issues whose `parent` matches the spec key. Use the explicit ticket keys if provided. If the list is truncated, recover the full in-scope set before claiming completion. Use `to-tickets` if the spec still needs a breakdown.
2. Load `version-control` before setting up the integration workspace. Reuse the run's existing checkpoint when resuming. Keep the spec key, ticket keys, and integrated changes in the handoff so a fresh session can continue.
3. Use one worker by default. When parallel work is authorized, schedule independent ready tickets in separate workspaces based on the current integration tip. Give each worker the spec, its ticket, and the acceptance checks. Have one coordinator handle integration and tracker updates.

## Work the ticket graph

1. Resume this run's interrupted `in_progress` ticket from its checkpoint, or select a `todo` ticket in this spec. Vostro's `issue start` updates status without locking it, so check for another active owner or session before proceeding. Read the explicit `blockedBy` list even if the ready queue shows the ticket. An in-scope prerequisite may be satisfied by a verified checkpoint on this run's integration base while tracker completion is pending. An external blocker needs verified delivery on a base the run can use. Resolve a canceled prerequisite by checking for a completed replacement or an agreed scope change.
2. Start the ticket, reproduce the missing or broken behavior, implement the slice, and run its acceptance checks through the normal entry point. Record the revision, command, and observed result. On failure, keep the evidence before retrying. Continue other independent work if this ticket is blocked.
3. Integrate each verified slice before dependent work starts. Record its revision and check results in the issue. Close a ticket with `vostro issue done <key> --note -` only after its changes are available on the base used by dependent workers. If they are still on a private integration workspace, use the recorded local checkpoints to unblock work within this run and defer tracker completion until the changes reach the shared base.
4. Re-read the ticket statuses and repeat as prerequisites clear. If nothing can run, distinguish work owned by someone else, unapproved or canceled scope, external blockers, and an incomplete graph. Preserve verified checkpoints and record the concrete blocker when no authorized work can move the spec forward.

## Verify and finish

Review the combined diff against the spec and exercise the whole feature through its declared acceptance scenarios. Run the relevant suite and fix integration failures before declaring success. Follow the repository's landing and cleanup workflow. When the agreed delivery condition is met, reconcile child issue states and close the spec with the verification evidence and the resulting revision or authorized PR link. Report anything still unverified or waiting for review.

If the run includes a `retro`, use the ticket and spec notes to review the completed or stalled run. Capture the evidence needed for that review before cleaning up temporary artifacts.
