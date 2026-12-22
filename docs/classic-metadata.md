# Classic Metadata Sources & Classification Conventions

## Data Sources
1. **Riot Data Dragon (`16.24.1`)**: `name`, `title`, `tags` (classes), `partype` (resource), `passive`, `stats.attackrange`.
2. **Meraki Analytics CDN (`champions.json`)**: `faction` (Runeterra region), `positions` (Summoner's Rift lanes/roles), `attackType` (`Melee` / `Ranged`), `releaseDate` (release year).

## Classification Conventions
- **Class (`tags`)**: Multi-value array from Data Dragon (`Fighter`, `Mage`, `Assassin`, `Tank`, `Marksman`, `Support`). Exact set match = Green; any shared tag = Amber; disjoint = Red.
- **Position(s) (`positions`)**: Multi-value array (`Top`, `Jungle`, `Middle`, `Bottom`, `Support`). Exact set match = Green; partial overlap = Amber; disjoint = Red.
- **Region (`region`)**: Normalized from Meraki `faction` (`unaffiliated` -> `Runeterra`, `mount-targon` -> `Targon`, `shadow-isles` -> `Shadow Isles`, `bandle-city` -> `Bandle City`).
- **Range (`attackType`)**: `Melee` or `Ranged` from Meraki `attackType`.
- **Release Year (`releaseYear`)**: Extracted from `releaseDate` (`YYYY`). Ordered numerical comparison with `↑` (target is newer) and `↓` (target is older).

## Excluded / Incomplete Champions
- `Locke` and `Zaahen` (present in Data Dragon `16.24.1` but not yet published in Meraki Analytics `champions.json`) are excluded from the Classic target pool (`171` eligible champions) rather than fabricating missing region/position/release metadata. They remain active in Abilities, Splash Art, and Statistics.
