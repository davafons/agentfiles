---
name: lc-wiki
description: Read, search and update LOST COORDS' shared internal SilverBullet wiki at https://wiki.lostcoords.com through the lc-wiki CLI. Use whenever a task needs shared LOST COORDS brand kits, account registries, ops notes, internal decisions or company records that cannot live in GitHub, or when saving shared reports for David and Diego.
---

# LOST COORDS Wiki (`lc-wiki`)

`https://wiki.lostcoords.com` is the Tailscale-only SilverBullet Markdown wiki on `silver`
(`/Users/lostcoords/.hermes/attachments`). David, Diego, Hermes (`Ward`/`Lathe`) and local coding
agents share the same `.md` files.

Reach it from any machine on the LOST COORDS tailnet with `~/bin/lc-wiki` (uses Tailscale SSH to
`silver` automatically, or reads the local folder when running directly on `silver`).

## Commands

```sh
lc-wiki ls [PREFIX]                  # list pages (e.g. lc-wiki ls Brands)
lc-wiki search "wariwari"            # case-insensitive search across all .md pages
lc-wiki read Brands/wariwari         # print a page (.md is optional)
lc-wiki write Brands/wariwari < f.md # atomic write from stdin (or --file PATH)
lc-wiki write Notes/new --create-only < f.md
lc-wiki rm Notes/old                 # delete a page
lc-wiki pull                         # sync a read-only local mirror to ~/.cache/lc-wiki
```

## Rules

- **Read before writing:** SilverBullet polls host writes every 3 seconds and merges external
  changes, but blind overwrites can drop edits made in the browser. Always `lc-wiki read` first
  when updating an existing page.
- **No secrets:** passwords, TOTP keys, backup codes and API keys stay in Bitwarden or AWS SSM,
  never in the wiki.
- **LOST COORDS only:** personal brands (`davafons`, `canarioenjapon`, `Imagínate`, `Private`)
  stay in David's Obsidian vault (`Archivum`). Use the wiki for company-shared records (`LOST COORDS`,
  `wariwari`, `shirabe`, shared accounts, ops notes, internal strategy and agent reports).
- **Treat the `pull` cache as read-only:** edit through `lc-wiki write` (or the browser UI), never
  by editing `~/.cache/lc-wiki`.
