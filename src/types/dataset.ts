export type SpellSlot = 'Q' | 'W' | 'E' | 'R';

export interface ChampionStats {
  hp: number;
  hpperlevel: number;
  mp: number;
  mpperlevel: number;
  movespeed: number;
  armor: number;
  armorperlevel: number;
  spellblock: number;
  spellblockperlevel: number;
  attackrange: number;
  hpregen: number;
  hpregenperlevel: number;
  mpregen: number;
  mpregenperlevel: number;
  crit: number;
  critperlevel: number;
  attackdamage: number;
  attackdamageperlevel: number;
  attackspeedperlevel: number;
  attackspeed: number;
}

export interface ChampionInfo {
  attack: number;
  defense: number;
  magic: number;
  difficulty: number;
}

export interface NormalizedPassive {
  name: string;
  description: string;
  imageUrl: string;
}

export interface NormalizedSpell {
  id: string;
  slot: SpellSlot;
  name: string;
  description: string;
  imageUrl: string;
  cooldownBurn: string;
  costBurn: string;
}

export interface NormalizedSkin {
  id: string;
  num: number;
  name: string;
  splashUrl: string;
  loadingUrl: string;
}

export interface NormalizedChampion {
  id: string;
  key: string;
  name: string;
  title: string;
  tags: string[];
  partype: string;
  blurb: string;
  lore: string;
  portraitUrl: string;
  stats: ChampionStats;
  info: ChampionInfo;
  passive: NormalizedPassive;
  spells: NormalizedSpell[];
  skins: NormalizedSkin[];
}

export interface ItemGold {
  base: number;
  total: number;
  sell: number;
  purchasable: boolean;
}

export interface NormalizedItem {
  id: string;
  name: string;
  plaintext: string;
  description: string;
  imageUrl: string;
  gold: ItemGold;
  tags: string[];
  from: string[];
  into: string[];
  maps: Record<string, boolean>;
}

export interface ChampionClassicMetadata {
  championId: string;
  source: 'meraki-analytics';
  region: string;
  positions: string[];
  attackType: 'Melee' | 'Ranged';
  releaseYear: number;
  releaseDate: string;
}

export interface DatasetManifest {
  schemaVersion: 1;
  source: 'riot-ddragon';
  patchVersion: string;
  locale: 'en_US';
  generatedAt: string;
  datasetHash: string;
  counts: {
    champions: number;
    abilities: number;
    skins: number;
    items: number;
  };
}

export interface NormalizedDataset {
  manifest: DatasetManifest;
  champions: NormalizedChampion[];
  items: NormalizedItem[];
}
