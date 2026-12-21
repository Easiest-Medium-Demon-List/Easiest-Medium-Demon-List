# EMDL v3

A clean rebuild of the Easiest Medium Demon List frontend.

## Data compatibility

The application reads the existing `/data` directory as-is. It does not rename, normalize, rewrite, or migrate any JSON files. The loader currently falls back to the original public EMDL repository when a local `/data` file is not present, so the new frontend can be previewed before the data directory is copied.

When moving the data, copy the complete existing `data/` directory into the repository root without changing filenames or contents.

## Deployment

This is a static Vue 3 site and can be deployed directly with Cloudflare Pages:
- Framework preset: None
- Build command: leave empty
- Build output directory: /

The leaderboard is calculated from the level JSON records and the existing scoring formula. Level metadata (Length, Tier, Enjoyment and MDS Tier) is enriched from the existing public spreadsheet.
