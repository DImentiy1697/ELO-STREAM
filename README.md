# AVALONE ELO — Free Fire Ranking Platform (Prototype v2)

Russian-language frontend prototype for a shared Free Fire player/guild ranking concept.

## What's new in v2
- Russian is the default interface language.
- All seeded/demo players, guilds, ratings and match results have been removed.
- Add players (nickname, optional UID, optional guild) and guilds.
- New players and guilds start at 1000 ELO.
- Enter 1v1 player matches or guild matches. ELO is recalculated immediately on save; no opponent confirmation is required.
- Match history records the winner, loser, score, ELO changes and timestamp.
- Streamer Studio includes team selection, score, scale, position, theme and visibility controls.
- Separate `overlay.html` page for OBS / PRISM Live browser-source capture.
- Data is persisted in browser localStorage for this prototype.

## Publish with GitHub Pages
Upload the contents of this folder to the root of your repository. In Settings → Pages choose `Deploy from a branch`, branch `main`, folder `/ (root)`, then Save.

## Important limitation
This version is a frontend prototype. Browser localStorage is not a shared database: data is only available in the browser/profile where it was entered. The overlay page reads data from the same browser origin and profile. It does **not** yet synchronize data between different streamers or devices.

To deliver the agreed global shared database (option B), the next development step is to connect Supabase (Postgres + Auth + Row Level Security), add streamer accounts/roles, and move players, guilds, matches and rating updates to server-side transactions. Do not treat localStorage data as authoritative or use it for an official global ranking.

## ELO calculation
K-factor = 32, starting rating = 1000. A match updates the winner and loser immediately when the result is saved. The prototype keeps a match record for traceability, but does not yet include administrator rollback/correction tools.

Fan-made project; not affiliated with Garena.
