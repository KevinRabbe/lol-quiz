import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { NormalizedChampion } from '../src/types/dataset.ts';

const MERAKI_CHAMPIONS_URL =
  'https://cdn.merakianalytics.com/riot/lol/resources/latest/en-US/champions.json';

interface RawMerakiChampion {
  id: number;
  key: string;
  name: string;
  faction?: string;
  positions?: string[];
  roles?: string[];
  attackType?: string;
  releaseDate?: string;
  releasePatch?: string;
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

const FACTION_LABELS: Record<string, string> = {
  unaffiliated: 'Runeterra',
  ionia: 'Ionia',
  shurima: 'Shurima',
  noxus: 'Noxus',
  freljord: 'Freljord',
  'mount-targon': 'Targon',
  void: 'Void',
  zaun: 'Zaun',
  piltover: 'Piltover',
  'bandle-city': 'Bandle City',
  'shadow-isles': 'Shadow Isles',
  demacia: 'Demacia',
  bilgewater: 'Bilgewater',
  ixtal: 'Ixtal',
};

const POSITION_LABELS: Record<string, string> = {
  TOP: 'Top',
  JUNGLE: 'Jungle',
  MIDDLE: 'Middle',
  BOTTOM: 'Bottom',
  SUPPORT: 'Support',
};

async function main(): Promise<void> {
  const champsRaw = await readFile(
    resolve(process.cwd(), 'src/data/generated/champions.json'),
    'utf8',
  );
  const champions = JSON.parse(champsRaw) as NormalizedChampion[];

  console.log('Fetching Meraki Analytics champion metadata...');
  const response = await fetch(MERAKI_CHAMPIONS_URL);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${MERAKI_CHAMPIONS_URL}`);
  }
  const merakiData = (await response.json()) as Record<string, RawMerakiChampion>;

  const metadataList: ChampionClassicMetadata[] = [];
  const excluded: string[] = [];

  for (const champ of champions) {
    const raw = merakiData[champ.id];
    if (!raw || !raw.faction || !raw.positions || raw.positions.length === 0 || !raw.releaseDate) {
      excluded.push(champ.id);
      continue;
    }

    const yearMatch = /^(\d{4})-/.exec(raw.releaseDate);
    if (!yearMatch?.[1]) {
      excluded.push(champ.id);
      continue;
    }

    const region = FACTION_LABELS[raw.faction] ?? raw.faction;
    const positions = raw.positions.map((p) => POSITION_LABELS[p] ?? p);
    const attackType: 'Melee' | 'Ranged' =
      raw.attackType === 'RANGED' ? 'Ranged' : 'Melee';

    metadataList.push({
      championId: champ.id,
      source: 'meraki-analytics',
      region,
      positions,
      attackType,
      releaseYear: Number(yearMatch[1]),
      releaseDate: raw.releaseDate,
    });
  }

  const outDir = resolve(process.cwd(), 'src/data/generated');
  await mkdir(outDir, { recursive: true });
  await writeFile(
    resolve(outDir, 'championMetadata.json'),
    `${JSON.stringify(metadataList, null, 2)}\n`,
    'utf8',
  );

  console.log(
    `Synced Classic metadata for ${metadataList.length}/${champions.length} champions. Excluded (incomplete/unverified): ${excluded.join(', ') || 'none'}`,
  );
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
