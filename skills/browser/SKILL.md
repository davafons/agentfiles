---
name: browser
description: Research current public information, or navigate, use and debug websites in David's Brave through ~/bin/playwright-cli. Use for web research that search alone can't settle and for any task that needs a real browser.
---

# Browser

For public research, source comparison, shopping research or current facts, read
[references/research.md](references/research.md) first. Use the browser only when search and
extraction aren't enough: the page needs JavaScript or a login, or the task needs interaction.

To check an app you are developing, use the project's own headless Playwright (its system tests
or screenshot script), not this browser.

## Drive Brave

Use `~/bin/playwright-cli`, never a global `playwright-cli`. Each activity is its own background
tab group in David's Brave profile:

```bash
~/bin/playwright-cli --activity=shopping attach --extension
~/bin/playwright-cli --activity=shopping goto https://example.com
~/bin/playwright-cli --activity=shopping snapshot
```

- Activity names are lowercase slugs of at most 40 characters. Keep one name for a flow and give
  parallel stateful flows separate names. Attaching again reuses the live group.
- The wrapper names the session from `CODEX_SESSION_ID` or `CLAUDE_CODE_SESSION_ID`. Other
  harnesses set a unique `PLAYWRIGHT_CLI_SESSION` on every call: Yuke uses
  `yuke-<current-session-id>`. Never pass `-s`/`--session` or make up a session ID.
- Everything runs in the background, clicks and typing in inactive tabs included. Don't open a
  window, minimize Brave or bring it to the front.
- `~/bin/playwright-cli <command> --help` shows the syntax. The official skill's guides (tracing,
  request mocking, storage state, running code) are in
  [references/playwright-cli/](references/playwright-cli/); read one only when the task needs it.
  `open`, `close`, `detach` and session flags are replaced by `attach --extension` and
  `--activity`.
- Take a fresh snapshot before interacting, and again after navigation, a redirect, a login or a
  popup. Use absolute paths for uploads, scripts and saved files. Debug with `console`,
  `requests`, `request`, `eval` and tracing in the tab, not DevTools.
- Keep an activity attached after replying so David can look at it and a follow-up can reuse it.
  When he says it is done, run `detach --close-tabs` for it.

## Boundaries

- Browser actions inside an owned tab group need no confirmation. Before an irreversible external
  action (a purchase, a post, a sent form), confirm unless the request already authorized that
  exact action and destination.
- Never use David's own tabs, another activity's tabs, or a tab while he controls it. When he needs
  to log in or fix a page, pause, let him use the tab, and continue after he says it is ready.
- Don't use raw CDP, Selenium, a browser MCP, AppleScript, `open -a` or a fresh Playwright
  browser for web pages. Computer Use is only for browser chrome the extension can't reach.
- A missing extension token or a failed attach is a setup problem to report, not a reason to use
  another browser. `~/bin/playwright-cli doctor` checks the setup read-only.
- Never print the extension token, the connection URL or the raw browser command line.
