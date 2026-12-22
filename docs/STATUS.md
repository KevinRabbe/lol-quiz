# Development Status — LoL Quiz

- **Current Milestone**: M02 — Core Gameplay Implementation (complete) → advancing to M03
- **Branch**: `milestone/02-core-gameplay` (merged to `main`)
- **Dataset**: Riot Data Dragon Patch `16.24.1` (173 champions, 865 abilities, 9,328 skins, 859 items; 171 champions with verified Meraki Analytics Classic metadata; 219 eligible Summoner's Rift items).

## Completed Milestones
- **M01 — Foundation**: TypeScript + Vite + Vitest, Data Dragon sync & SHA-256 validation, MinigameRegistry, shared QuizEngine, DST-safe Europe/Berlin 03:00 daily infrastructure, versioned local persistence, responsive dark navy/cyan UI, GitHub Actions CI/CD.
- **M02 — Core Gameplay**:
  - Implemented Classic (171 eligible champions, attribute comparison grid, duplicate prevention, surrender/hints), Abilities (4 variants, Q/W/E/R + Passive, spoiler/variable filtering), Splash Art (champion & skin variants, difficulty-scaled crop, progressive zoom, graceful asset-error skip), Statistics (Level 1 Base comparisons, strict tie prevention), and Items (219 validated Summoner's Rift items, 5 variants).
  - Replaced diagnostic home screen with player-facing Home & QuizPlayer UI.
  - Verified 5,000 bulk-generated questions (1,000/category), 17/17 Vitest tests, and desktop/mobile browser gameplay.

## Next Milestone
- **M03 — Extended Content**: Voice Lines source research/implementation (or blocker documentation) + Lore minigame.
- **M04 — Progression**: Daily Challenges, streaks, historical archive, and statistics.
- **M05 — Playtest**: Full Free Play configurator, Quick Play, Stream View polish, and playtesting.
- **M06 — Release**: Data maintenance workflow and live GitHub Pages deployment verification.
