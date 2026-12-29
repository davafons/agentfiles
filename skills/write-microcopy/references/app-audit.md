# Full app copy audit

Start with what the user asked for. A review produces findings. A request to apply fixes also changes the product. Treat deletion of unused translations as a separate cleanup and only run it when requested. Keep publishing separate.

## Map the text to the product

- Read the project’s language, brand, technical and testing guidance. Identify supported platforms and locales. Use `write-copy` for public, editorial and promotional text.
- Take a baseline that includes existing working changes. Find every locale file and catalog in scope, including feature-specific files, packages, permission prompts and regional variants. Look for hard-coded UI strings, server messages, generated text and accessibility labels outside those files. Report what you actually covered.
- Build a searchable table with the platform, bundle or namespace, key, locale values, source location, screen or state and review outcome. Track missing and deliberately empty values separately. Distinguish literal calls, computed keys, framework conventions and unconfirmed uses. Record plural variants without inflating the count of distinct messages.
- Walk the flow in task order. Group titles with their controls, help, confirmations, errors and completion messages. Include sheets, menus, empty results and permission or offline states. Trace the handler before making a claim about access, money, data loss, timing or undo.

## Compare and edit

Match equivalent actions by meaning and state. A label like “Share” can describe a button or a person’s portion of a bill. Split a reused key if the target language needs different meanings. Check terminology and consequences across languages and platforms. Preserve real differences such as a web save taking effect immediately while a phone syncs later.

Flag contradictory or misleading copy first. Then remove repetition, including subtitles that only restate the heading. Preserve conditions users need before they act. Keep placeholders, formatting, markup, accessibility, plural rules and required search terms intact. Use the project’s translation tooling.

## Verify usage and changes

Unused-key reports are leads. Check computed families, fallback locales, plural branches, framework lookups, templates, configuration, test fixtures, shared bundles and generated symbols. Compare fresh compiler extraction with source where available. Confirm a real caller for generated declarations. Remove only reviewed entries with no remaining use. Keep uncertain entries listed with the reason.

Run the relevant localization, build and behavior checks. Verify representative screens at narrow widths in the supported languages, including long values, errors and counts. Check that the accessible action still matches its visible control. Preserve the behavior a test protects when updating obsolete wording.

Summarize what changed, intentional platform differences, unresolved uses, tests and gaps. For a large audit, provide the table with before and after values and a few screen comparisons. Separate the number of keys inventoried from the number of screens exercised.
