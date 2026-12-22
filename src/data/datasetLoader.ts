import championsJson from './generated/champions.json';
import itemsJson from './generated/items.json';
import manifestJson from './generated/manifest.json';
import type { DatasetManifest, NormalizedChampion, NormalizedItem } from '../types/dataset';

const manifest = manifestJson as DatasetManifest;
const champions = championsJson as NormalizedChampion[];
const items = itemsJson as NormalizedItem[];

const championByIdMap = new Map<string, NormalizedChampion>(
  champions.map((champ) => [champ.id.toLowerCase(), champ]),
);

const itemByIdMap = new Map<string, NormalizedItem>(items.map((item) => [item.id, item]));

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

export function getItemById(id: string): NormalizedItem | undefined {
  return itemByIdMap.get(id);
}
