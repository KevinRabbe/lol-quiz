# Development Status — LoL Quiz

- **Current Milestone**: M04 — Daily Challenges & Progression (complete) → advancing to M05
- **Branch**: `milestone/04-progression` (merging to `main`)
- **Latest Verified Tests**: 19/19 passing (5 test files)

## Completed Milestones
- **M01 — Foundation**: Core engine, Data Dragon pipeline, DST-safe daily infra, persistence, CI/CD.
- **M02 — Core Gameplay**: Classic, Abilities, Splash Art, Statistics, Items.
- **M03 — Extended Content**: Voice Lines (CommunityDragon 173/173 VO `.ogg`) and Lore (curated + automated).
- **M04 — Daily Challenges & Progression**:
  - Frozen `DailyChallengeRecord` with full `questionsByCategory`, `scoringVersion`, `resetAtUtc`, `patchVersion`, `generatorVersion`.
  - Static archive publisher (`scripts/publish-daily.ts` -> `public/daily-archive/2026-12-22.json`).
  - `src/daily/progression.ts`: daily streak, category streaks, perfect streak, historical-play streak isolation, separate Daily vs Free Play stats, `v1 -> v2` persistence migration.
