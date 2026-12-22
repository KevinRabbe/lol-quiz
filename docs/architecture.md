# Architecture Decisions — LoL Quiz (M01 Foundation)

## 1. Static Client-Side Architecture (GitHub Pages)
- **Decision**: React + TypeScript + Vite static SPA deployed to GitHub Pages (`/lol-quiz/` base in production).
- **Rationale**: Zero backend cost, zero account friction for Discord screen-sharing groups, instant static CDN caching.

## 2. Normalized Data Dragon Pipeline (`scripts/sync-ddragon.ts`)
- **Decision**: Fetch `versions.json`, `championFull.json`, and `item.json` at sync time, normalize into `src/data/generated/{manifest,champions,items}.json`, and verify integrity with `scripts/validate-data.ts` (including SHA-256 `datasetHash`).
- **Rationale**: `championFull.json` provides complete spells, passives, skins, base stats, and champion lore in one request without fabricating any attributes. Unnamed internal Data Dragon item placeholders are filtered out during normalization.

## 3. Modular Minigame Registry & Shared Quiz Engine (`src/engine/`)
- **Decision**: Decouple category-specific question generation and answer evaluation (`MinigameDefinition`) from session lifecycle, progressive hints, and answer normalization (`quizEngine.ts`).
- **Rationale**: M02 and M03 categories can be added independently without rewriting session recovery, UI feedback, or persistence.

## 4. DST-Safe Daily Challenge Infrastructure (`src/daily/dailyInfrastructure.ts`)
- **Decision**: Compute `Europe/Berlin` 03:00 daily keys and next reset instants via `Intl.DateTimeFormat` wall-clock resolution + iterative UTC convergence (`berlinWallClockToUtc`), paired with deterministic FNV-1a + Mulberry32 seeded PRNG and frozen `DailyChallengeRecord` archives.
- **Rationale**: Handles CET/CEST spring-forward and fall-back transitions without external timezone libraries, and freezes historical challenges against subsequent patch or generator updates.

## 5. Versioned Local Persistence (`src/persistence/storage.ts`)
- **Decision**: Store all client state under a single versioned envelope (`schemaVersion: 1`) with separate `dailyStats` and `freePlayStats`, `activeSession` recovery, `dailyArchive`, and an exportable JSON feedback report generator.
- **Rationale**: Supports future schema migrations cleanly and recovers gracefully from corrupted or incompatible local storage.
