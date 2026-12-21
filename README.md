# EMDL

Clean rebuild of the Easiest Medium Demon List. The `data/` directory is the preserved source-data layer; the interface is being developed independently.

## Current structure
- `data/` — source JSON data.
- `src/data.js` — data loading and scoring logic.
- `src/main.js` — application entry point and hash navigation.
- `src/base.css` — site layout and responsive styles.
- `assets/emdl-logo.svg` — editable vector logo used by the home link.

## Navigation
The logo returns to Home. The navigation currently includes List, Demotes, Legacy, Blacklists, Platformer, Leaderboard and Packs. List-category pages read their ranked entries from the preserved data files.

## Discord
Set `DISCORD_INVITE_URL` near the top of `src/main.js` to the server's real invite URL.

## Local development
Serve the repository root with a static HTTP server. ES modules and JSON fetches should not be opened using `file://`.
