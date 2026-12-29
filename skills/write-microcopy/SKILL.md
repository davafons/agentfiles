---
name: write-microcopy
description: Use when writing, implementing or reviewing product UI text and for full app copy audits across screens, platforms and locales. Covers screen titles, subtitles, descriptions, buttons, form labels, settings, dialogs, onboarding, errors, empty states and accessible names. Apply during coding and localization too, routing marketing, editorial and SEO copy to write-copy.
---

# Write microcopy

Help people understand where they are, what just happened and what their next action will do. Choose the skill by the purpose of each line. On a landing page, use `write-copy` for the hero and this skill for the sign-up form's labels, submit button and validation. App Store titles and subtitles belong to `write-copy`, however short.

For an app-wide review, localization cleanup or cross-platform comparison, read [Full app copy audit](references/app-audit.md). For individual screens or strings, continue here.

## Read the screen

Check the user's task, nearby controls and current values. Trace the handler and state changes when code is available. A screenshot alone can't tell you whether closing a dialog saves a draft. If a missing fact changes the choice, ask one focused question or flag the gap outside the UI.

Follow the project's voice, terms and platform conventions. Write from the same facts in conversational English, friendly です・ます for Japanese explanations and everyday tú for Spain. Look up only relevant entries in [the shared voice guide](../write-copy/references/voice.md), including any project rule for welcomes, thanks and rewards. A single exclamation mark can suit a genuine celebration. Keep controls and recovery instructions calm.

## Write the controls first

Name the immediate action and its target. A file picker starts with "Choose file", 「ファイルを選択」 or "Elegir archivo". Save "Upload" for the step that starts the transfer. In a confirmation, give each choice a distinct label, such as "Discard draft" and "Keep editing".

Give fields persistent labels. Placeholders can show examples. Required instructions must remain available after typing.

Use the title to name the task, object or state. Cover the body text and read the title, values and controls together. What could someone still misunderstand? Under "Invite teammates", drop "Invite people to your team". Keep "Each new member costs £8 a month" if that's the price. Omit a subtitle or description when it adds nothing. Leave good text alone.

## Check what changes the decision

- **Scope and access.** Identify the affected account, people or items. Distinguish selected rows, this page and all matches. Say who gets which rights and when. For exports, check included fields, format, recipient and link expiry.
- **Commitment.** Before confirmation, surface unexpected costs, renewal and access dates, refund terms or permanent loss. Say who can undo the action and for how long.
- **State.** Distinguish first use, no matches, loading and failure. Offer an available action such as "Create a project" or "Clear filters". Match feedback to the actual state, from queued to sent to delivered.
- **Recovery.** Say what failed, what survived if known and how to recover. Check the actual boundary. If 5 MB is allowed, say "Choose a file up to 5 MB". If 5 MB fails, say "Choose a file under 5 MB".

## Deliver

Edit in place for coding tasks. Preserve behavior, required wording, confirmations, accessibility, localization keys, placeholders and plurals. Check long names, missing values and counts of zero, one and many. Keep the visible label in the accessible name and retain context that distinguishes repeated controls.

For copy alone, default to one version in screen order. For review, leave the source untouched. Show what can go and which misunderstanding each change prevents. Keep redesign suggestions separate.

Verify each locale's actors, restrictions, amounts, dates and recovery paths against the source.
