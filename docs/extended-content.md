# Extended Content Sources & Rules (M03)

## 1. Voice Lines (`src/minigames/voice.ts`)
- **Source**: CommunityDragon (`raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/`).
- **Audio Mappings**:
  - `champion-choose-vo/{championKey}.ogg` (Champion Select Pick quotes — Easy/Normal)
  - `champion-ban-vo/{championKey}.ogg` (Champion Select Ban quotes — Hard)
- **Validation**: Verified HTTP 200, `audio/ogg`, and `Access-Control-Allow-Origin: *` across all 173/173 Data Dragon champion keys.
- **Compliance & Fallback**: Original Riot audio assets served via CommunityDragon; no synthetic/fake audio. Audio load/playback failures trigger a non-penalizing `Skip (No Penalty)` action.

## 2. Lore (`src/minigames/lore.ts`, `src/data/curatedLore.ts`)
- **Automated Canonical Sources**:
  - Riot Data Dragon `title` and `lore` biography excerpts (with champion name & ID redaction and unresolved variable filtering).
  - Meraki Analytics `faction` region taxonomy (171 verified champions).
- **Curated Canonical Pool**: `CURATED_LORE_QUESTIONS` (12 source-attributed questions on relationships, factions, species, and canonical events such as the Ruination, Darkin, Trifarix, and Shurima's fall).
- **Canon Policy**: Only canonical League universe lore is included; alternative-universe (skin-line) lore is excluded from Lore questions.
