import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  createManifest,
  DDRAGON_BASE_URL,
  normalizeChampions,
  normalizeItems,
  validateNormalizedDataset,
  type RawDDragonChampionFullResponse,
  type RawDDragonItemResponse,
} from '../src/data/ddragonNormalizer.ts';

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${url}`);
  }
  return (await response.json()) as T;
}

async function main(): Promise<void> {
  const targetVersionArg = process.argv[2];
  const versions = await fetchJson<string[]>(`${DDRAGON_BASE_URL}/api/versions.json`);
  const patchVersion = targetVersionArg ?? versions[0];

  if (!patchVersion) {
    throw new Error('Could not resolve a Data Dragon patch version.');
  }

  console.log(`Syncing Riot Data Dragon patch ${patchVersion}...`);

  const [rawChampions, rawItems] = await Promise.all([
    fetchJson<RawDDragonChampionFullResponse>(
      `${DDRAGON_BASE_URL}/cdn/${patchVersion}/data/en_US/championFull.json`,
    ),
    fetchJson<RawDDragonItemResponse>(
      `${DDRAGON_BASE_URL}/cdn/${patchVersion}/data/en_US/item.json`,
    ),
  ]);

  const champions = normalizeChampions(rawChampions, patchVersion);
  const items = normalizeItems(rawItems, patchVersion);

  const payloadForHash = JSON.stringify({ patchVersion, champions, items });
  const datasetHash = createHash('sha256').update(payloadForHash).digest('hex');

  const manifest = createManifest(patchVersion, champions, items, datasetHash);
  const dataset = { manifest, champions, items };

  const validation = validateNormalizedDataset(dataset);
  if (!validation.valid) {
    console.error('Dataset validation failed:');
    for (const err of validation.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  if (validation.warnings.length > 0) {
    console.warn(`Validation warnings (${validation.warnings.length}):`);
    for (const warn of validation.warnings.slice(0, 10)) {
      console.warn(`  - ${warn}`);
    }
  }

  const outDir = resolve(process.cwd(), 'src/data/generated');
  await mkdir(outDir, { recursive: true });

  await Promise.all([
    writeFile(resolve(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8'),
    writeFile(resolve(outDir, 'champions.json'), `${JSON.stringify(champions, null, 2)}\n`, 'utf8'),
    writeFile(resolve(outDir, 'items.json'), `${JSON.stringify(items, null, 2)}\n`, 'utf8'),
  ]);

  console.log(
    `Synced ${manifest.counts.champions} champions (${manifest.counts.abilities} abilities, ${manifest.counts.skins} skins) and ${manifest.counts.items} items.`,
  );
  console.log(`Dataset hash: ${datasetHash}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
