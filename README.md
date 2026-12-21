# EMDL v3

A clean rebuild of the Easiest Medium Demon List frontend.

## Data compatibility

The complete original `/data` directory has been copied into this repository. All 444 files have been verified against the original repository by Git blob SHA: every filename and every file's contents are identical. The application reads these files directly and does not rename, normalize, rewrite, or migrate them.

## Features

- Home page, weekly demons, staff, and searchable/paginated changelog
- Main list with search, level details, records, pack tags, video embeds, and copyable IDs
- Player leaderboard with verified, completed, progressed records, and pack completion
- 57 community packs
- Roulette with list-section selection, saved progress, import, and export
- Persistent light/dark theme and responsive mobile layout

## Deployment

Static Vue 3 site for Cloudflare Pages:
- Framework preset: None
- Build command: leave empty
- Build output directory: /

The leaderboard is calculated from the original level JSON records and the existing scoring formula. Length, Tier, Enjoyment, and MDS Tier are enriched from the existing public spreadsheet.
