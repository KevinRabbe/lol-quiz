# Development Status — LoL Quiz

- **Current Milestone**: M03 — Extended Content (complete) → advancing to M04
- **Branch**: `milestone/03-extended-content` (merging to `main`)
- **Dataset**: Riot Data Dragon Patch `16.24.1` (173 champions, 865 abilities, 9,328 skins, 859 items), Meraki Analytics (171 Classic metadata), CommunityDragon VO (173/173 Choose & Ban `.ogg` voice lines), Curated Canonical Lore (12 questions + automated bios/titles/regions).

## Completed Milestones
- **M01 — Foundation**: Core engine, Data Dragon pipeline, DST-safe daily infra, persistence, CI/CD.
- **M02 — Core Gameplay**: Classic, Abilities, Splash Art, Statistics, Items.
- **M03 — Extended Content**:
  - **Voice Lines**: Verified CommunityDragon `champion-choose-vo` and `champion-ban-vo` `.ogg` endpoints (`HTTP 200`, `audio/ogg`, `CORS *`) for all 173 champions; implemented audio replay, volume control, difficulty-based clip selection, and non-penalizing playback error skip.
  - **Lore**: Implemented canonical Lore minigame (curated Universe questions + Data Dragon bios/titles + Meraki regions).
  - **Tests**: 18/18 tests passing (including 7,000 bulk-generated questions across all 7 categories).
