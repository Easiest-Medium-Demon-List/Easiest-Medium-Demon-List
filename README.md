# EMDL

A clean rebuild of the Easiest Medium Demon List.

## Project structure

- `data/` — source data. This directory is retained unchanged.
- `src/data.js` — data loading, list categorization, level loading, scoring, leaderboard aggregation, and changelog formatting.
- `src/main.js` — application entry point.
- `src/base.css` — minimal baseline styles.
- `index.html` — document entry point.

## Data contract

The app reads the existing JSON files in `data/`. Ranked entries come from `data/_list.json`, with display metadata from `data/_list-summary.json`. Individual level records are loaded from their matching JSON files.

The current rank sections are:
- List: 1–150
- Legacy: 151–305
- Demotes: 306–433
- Blacklist: 434 onward

Leaderboard points are calculated from verifier and player records and accumulated across all four sections.

## Local development

Serve this directory with any static HTTP server. ES modules and JSON fetches do not work reliably when opening `index.html` directly through `file://`.

The UI is intentionally a blank starting point; no previous EMDL interface has been carried over.
