import type {
  ChampionInfo,
  ChampionStats,
  DatasetManifest,
  NormalizedChampion,
  NormalizedDataset,
  NormalizedItem,
  NormalizedSkin,
  NormalizedSpell,
  SpellSlot,
} from '../types/dataset';

export const DDRAGON_BASE_URL = 'https://ddragon.leagueoflegends.com';

const SPELL_SLOTS: readonly SpellSlot[] = ['Q', 'W', 'E', 'R'];

export interface RawDDragonChampionFull {
  id: string;
  key: string;
  name: string;
  title: string;
  image: { full: string };
  skins: Array<{ id: string; num: number; name: string }>;
  lore: string;
  blurb: string;
  tags: string[];
  partype: string;
  info: ChampionInfo;
  stats: ChampionStats;
  spells: Array<{
    id: string;
    name: string;
    description: string;
    cooldownBurn: string;
    costBurn: string;
    image: { full: string };
  }>;
  passive: {
    name: string;
    description: string;
    image: { full: string };
  };
}

export interface RawDDragonChampionFullResponse {
  type: string;
  format: string;
  version: string;
  data: Record<string, RawDDragonChampionFull>;
}

export interface RawDDragonItem {
  name: string;
  description: string;
  plaintext?: string;
  into?: string[];
  from?: string[];
  image: { full: string };
  gold: {
    base: number;
    purchasable: boolean;
    total: number;
    sell: number;
  };
  tags?: string[];
  maps?: Record<string, boolean>;
}

export interface RawDDragonItemResponse {
  type: string;
  version: string;
  data: Record<string, RawDDragonItem>;
}

/**
 * Strips Data Dragon HTML-like markup tags (e.g. `<br>`, `<stats>`, `<attention>`)
 * while preserving readable spacing.
 */
export function cleanDDragonText(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?li>/gi, '\n- ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildChampionPortraitUrl(version: string, imageFull: string): string {
  return `${DDRAGON_BASE_URL}/cdn/${version}/img/champion/${imageFull}`;
}

export function buildSpellIconUrl(version: string, imageFull: string): string {
  return `${DDRAGON_BASE_URL}/cdn/${version}/img/spell/${imageFull}`;
}

export function buildPassiveIconUrl(version: string, imageFull: string): string {
  return `${DDRAGON_BASE_URL}/cdn/${version}/img/passive/${imageFull}`;
}

export function buildItemIconUrl(version: string, imageFull: string): string {
  return `${DDRAGON_BASE_URL}/cdn/${version}/img/item/${imageFull}`;
}

export function buildSkinSplashUrl(championId: string, skinNum: number): string {
  return `${DDRAGON_BASE_URL}/cdn/img/champion/splash/${championId}_${skinNum}.jpg`;
}

export function buildSkinLoadingUrl(championId: string, skinNum: number): string {
  return `${DDRAGON_BASE_URL}/cdn/img/champion/loading/${championId}_${skinNum}.jpg`;
}

export function normalizeChampions(
  rawResponse: RawDDragonChampionFullResponse,
  patchVersion: string,
): NormalizedChampion[] {
  const entries = Object.values(rawResponse.data);

  return entries
    .map((raw): NormalizedChampion => {
      const spells: NormalizedSpell[] = raw.spells.slice(0, 4).map((spell, idx) => ({
        id: spell.id,
        slot: SPELL_SLOTS[idx] ?? 'Q',
        name: spell.name.trim(),
        description: cleanDDragonText(spell.description),
        imageUrl: buildSpellIconUrl(patchVersion, spell.image.full),
        cooldownBurn: spell.cooldownBurn,
        costBurn: spell.costBurn,
      }));

      const skins: NormalizedSkin[] = raw.skins.map((skin) => ({
        id: skin.id,
        num: skin.num,
        name: skin.name === 'default' ? raw.name : skin.name.trim(),
        splashUrl: buildSkinSplashUrl(raw.id, skin.num),
        loadingUrl: buildSkinLoadingUrl(raw.id, skin.num),
      }));

      return {
        id: raw.id,
        key: raw.key,
        name: raw.name.trim(),
        title: raw.title.trim(),
        tags: [...raw.tags],
        partype: raw.partype.trim(),
        blurb: cleanDDragonText(raw.blurb),
        lore: cleanDDragonText(raw.lore),
        portraitUrl: buildChampionPortraitUrl(patchVersion, raw.image.full),
        stats: { ...raw.stats },
        info: { ...raw.info },
        passive: {
          name: raw.passive.name.trim(),
          description: cleanDDragonText(raw.passive.description),
          imageUrl: buildPassiveIconUrl(patchVersion, raw.passive.image.full),
        },
        spells,
        skins,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function normalizeItems(
  rawResponse: RawDDragonItemResponse,
  patchVersion: string,
): NormalizedItem[] {
  return Object.entries(rawResponse.data)
    .filter(([, raw]) => Boolean(raw.name && raw.name.trim().length > 0))
    .map(([id, raw]): NormalizedItem => ({
      id,
      name: raw.name.trim(),
      plaintext: cleanDDragonText(raw.plaintext ?? ''),
      description: cleanDDragonText(raw.description),
      imageUrl: buildItemIconUrl(patchVersion, raw.image.full),
      gold: {
        base: raw.gold.base,
        total: raw.gold.total,
        sell: raw.gold.sell,
        purchasable: raw.gold.purchasable,
      },
      tags: raw.tags ? [...raw.tags] : [],
      from: raw.from ? [...raw.from] : [],
      into: raw.into ? [...raw.into] : [],
      maps: raw.maps ? { ...raw.maps } : {},
    }))
    .sort((a, b) => Number(a.id) - Number(b.id));
}

export interface DatasetValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateNormalizedDataset(dataset: NormalizedDataset): DatasetValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const { manifest, champions, items } = dataset;

  if (manifest.schemaVersion !== 1) {
    errors.push(`Unsupported dataset schemaVersion: ${String(manifest.schemaVersion)}`);
  }
  if (!manifest.patchVersion || !/^\d+\.\d+\.\d+$/.test(manifest.patchVersion)) {
    errors.push(`Invalid patchVersion in manifest: "${manifest.patchVersion}"`);
  }
  if (!manifest.datasetHash || manifest.datasetHash.length < 16) {
    errors.push('Missing or invalid datasetHash in manifest.');
  }

  if (champions.length < 140) {
    errors.push(`Expected at least 140 champions from Data Dragon, got ${champions.length}.`);
  }

  const championIds = new Set<string>();
  let totalAbilities = 0;
  let totalSkins = 0;

  for (const champ of champions) {
    if (!champ.id || !champ.name) {
      errors.push(`Champion missing id or name: ${JSON.stringify(champ)}`);
      continue;
    }
    if (championIds.has(champ.id)) {
      errors.push(`Duplicate champion id: ${champ.id}`);
    }
    championIds.add(champ.id);

    if (!champ.portraitUrl.startsWith('https://')) {
      errors.push(`Champion ${champ.id} has invalid portraitUrl: ${champ.portraitUrl}`);
    }
    if (!champ.lore) {
      warnings.push(`Champion ${champ.id} has empty lore.`);
    }
    if (champ.spells.length !== 4) {
      errors.push(`Champion ${champ.id} expected 4 spells, got ${champ.spells.length}.`);
    }
    if (!champ.passive.name || !champ.passive.imageUrl.startsWith('https://')) {
      errors.push(`Champion ${champ.id} has incomplete passive data.`);
    }
    if (champ.skins.length === 0) {
      errors.push(`Champion ${champ.id} has no skins.`);
    }

    totalAbilities += champ.spells.length + 1;
    totalSkins += champ.skins.length;
  }

  if (items.length < 100) {
    errors.push(`Expected at least 100 items from Data Dragon, got ${items.length}.`);
  }

  const itemIds = new Set<string>();
  for (const item of items) {
    if (!item.id || !item.name) {
      errors.push(`Item missing id or name: ${item.id}`);
      continue;
    }
    if (itemIds.has(item.id)) {
      errors.push(`Duplicate item id: ${item.id}`);
    }
    itemIds.add(item.id);
    if (!item.imageUrl.startsWith('https://')) {
      errors.push(`Item ${item.id} has invalid imageUrl: ${item.imageUrl}`);
    }
  }

  if (manifest.counts.champions !== champions.length) {
    errors.push(
      `Manifest champion count (${manifest.counts.champions}) does not match actual (${champions.length}).`,
    );
  }
  if (manifest.counts.abilities !== totalAbilities) {
    errors.push(
      `Manifest abilities count (${manifest.counts.abilities}) does not match actual (${totalAbilities}).`,
    );
  }
  if (manifest.counts.skins !== totalSkins) {
    errors.push(
      `Manifest skins count (${manifest.counts.skins}) does not match actual (${totalSkins}).`,
    );
  }
  if (manifest.counts.items !== items.length) {
    errors.push(
      `Manifest items count (${manifest.counts.items}) does not match actual (${items.length}).`,
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

export function createManifest(
  patchVersion: string,
  champions: NormalizedChampion[],
  items: NormalizedItem[],
  datasetHash: string,
  generatedAt = new Date().toISOString(),
): DatasetManifest {
  const abilities = champions.reduce((sum, c) => sum + c.spells.length + 1, 0);
  const skins = champions.reduce((sum, c) => sum + c.skins.length, 0);

  return {
    schemaVersion: 1,
    source: 'riot-ddragon',
    patchVersion,
    locale: 'en_US',
    generatedAt,
    datasetHash,
    counts: {
      champions: champions.length,
      abilities,
      skins,
      items: items.length,
    },
  };
}
