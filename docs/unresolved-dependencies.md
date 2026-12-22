# Unresolved Dependencies (M01)

Per project rules, missing attributes, voice recordings, and extended lore are **not fabricated**.

## 1. Champion Voice Recordings (M03 — Voice Lines)
- **Status**: `blocked-dependency`
- **Gap**: Riot Data Dragon does not host champion voice-over audio files (`.ogg`/`.wav`).
- **Next Step (M03)**: Investigate CommunityDragon (`raw.communitydragon.org`) VO audio banks and licensing/CORS behavior before enabling the `voice` minigame.

## 2. Extended Universe Lore (M03 — Lore)
- **Status**: `foundation` (partial data available)
- **Gap**: Data Dragon `championFull.json` provides each champion's `lore` bio and `blurb`, but does not include Universe short stories, region/faction taxonomy, or non-champion League lore.
- **Next Step (M03)**: Evaluate permitted Universe/CommunityDragon lore sources or curated verified fact sets.

## 3. Classic Wordle-Style Metadata (M02 — Classic)
- **Status**: `foundation`
- **Gap**: Data Dragon provides `tags`, `partype`, `info`, `stats`, and `title`, but does not include champion release year, gender, species, lane/position, or Runeterra region.
- **Next Step (M02)**: Source verified metadata from CommunityDragon / Meraki Analytics (or clearly scoped Data Dragon attributes) without fabricating values.
