# EMDL v3

A clean rebuild of the Easiest Medium Demon List frontend.

## Data compatibility

The application reads the original `/data` directory without changing filenames, JSON structures, IDs, values, or record contents. A GitHub Actions workflow imports the entire current `/data` directory from the original EMDL repository unchanged. The frontend also has a temporary fallback to the original public repository while the import runs.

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
