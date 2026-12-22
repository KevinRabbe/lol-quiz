import championMetadataJson from './generated/championMetadata.json';
import championsJson from './generated/champions.json';
import itemsJson from './generated/items.json';
import manifestJson from './generated/manifest.json';
import type {
  ChampionClassicMetadata,
  DatasetManifest,
  NormalizedChampion,
  NormalizedItem,
} from '../types/dataset';

const manifest = manifestJson as DatasetManifest;
const champions = championsJson as NormalizedChampion[];
const items = itemsJson as NormalizedItem[];
const championMetadata = championMetadataJson as ChampionClassicMetadata[];

const championByIdMap = new Map<string, NormalizedChampion>(
  champions.map((champ) => [champ.id.toLowerCase(), champ]),
);

const championMetadataByIdMap = new Map<string, ChampionClassicMetadata>(
  championMetadata.map((meta) => [meta.championId.toLowerCase(), meta]),
);

const itemByIdMap = new Map<string, NormalizedItem>(items.map((item) => [item.id, item]));

/**
 * Validated Summoner's Rift eligible item pool:
 * - Available on Summoner's Rift (map "11")
 * - Purchasable and positive total gold cost
 * - Standard 4-digit item IDs (< 10000) to exclude ARAM/Arena/mode variants (e.g. 32xxxx, 66xxxx)
 * - Deduplicated by normalized item name (keeping lowest numeric ID)
 */
const eligibleItems: NormalizedItem[] = (() => {
  const seenNames = new Set<string>();
  const result: NormalizedItem[] = [];
  for (const item of items) {
    const numericId = Number(item.id);
    if (
      item.maps['11'] !== true ||
      !item.gold.purchasable ||
      item.gold.total <= 0 ||
      !Number.isFinite(numericId) ||
      numericId >= 10000
    ) {
      continue;
    }
    const normName = item.name.trim().toLowerCase();
    if (seenNames.has(normName)) {
      continue;
    }
    seenNames.add(normName);
    result.push(item);
  }
  return result;
})();

export function normalizeLookupText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export function getDatasetManifest(): DatasetManifest {
  return manifest;
}

export function getChampions(): readonly NormalizedChampion[] {
  return champions;
}

export function getChampionById(id: string): NormalizedChampion | undefined {
  return championByIdMap.get(id.toLowerCase());
}

export function getChampionMetadataList(): readonly ChampionClassicMetadata[] {
  return championMetadata;
}

export function getChampionMetadata(championId: string): ChampionClassicMetadata | undefined {
  return championMetadataByIdMap.get(championId.toLowerCase());
}

export function searchChampions(query: string, limit = 8): NormalizedChampion[] {
  const normalizedQuery = normalizeLookupText(query);
  if (!normalizedQuery) {
    return champions.slice(0, limit);
  }

  const startsWithMatches: NormalizedChampion[] = [];
  const containsMatches: NormalizedChampion[] = [];

  for (const champ of champions) {
    const normName = normalizeLookupText(champ.name);
    const normId = normalizeLookupText(champ.id);
    if (normName.startsWith(normalizedQuery) || normId.startsWith(normalizedQuery)) {
      startsWithMatches.push(champ);
    } else if (normName.includes(normalizedQuery) || normId.includes(normalizedQuery)) {
      containsMatches.push(champ);
    }
  }

  return [...startsWithMatches, ...containsMatches].slice(0, limit);
}

export function getItems(): readonly NormalizedItem[] {
  return items;
}

export function getEligibleItems(): readonly NormalizedItem[] {
  return eligibleItems;
}

export function getItemById(id: string): NormalizedItem | undefined {
  return itemByIdMap.get(id);
}
