import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { validateNormalizedDataset } from '../src/data/ddragonNormalizer.ts';
import type { DatasetManifest, NormalizedChampion, NormalizedItem } from '../src/types/dataset.ts';

async function main(): Promise<void> {
  const dataDir = resolve(process.cwd(), 'src/data/generated');

  const [manifestRaw, championsRaw, itemsRaw] = await Promise.all([
    readFile(resolve(dataDir, 'manifest.json'), 'utf8'),
    readFile(resolve(dataDir, 'champions.json'), 'utf8'),
    readFile(resolve(dataDir, 'items.json'), 'utf8'),
  ]);

  const manifest = JSON.parse(manifestRaw) as DatasetManifest;
  const champions = JSON.parse(championsRaw) as NormalizedChampion[];
  const items = JSON.parse(itemsRaw) as NormalizedItem[];

  const expectedHash = createHash('sha256')
    .update(JSON.stringify({ patchVersion: manifest.patchVersion, champions, items }))
    .digest('hex');

  const validation = validateNormalizedDataset({ manifest, champions, items });
  if (manifest.datasetHash !== expectedHash) {
    validation.valid = false;
    validation.errors.push(
      `Dataset hash mismatch: manifest=${manifest.datasetHash}, computed=${expectedHash}`,
    );
  }

  if (!validation.valid) {
    console.error('Data validation failed:');
    for (const err of validation.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `Data validation passed for patch ${manifest.patchVersion}: ${manifest.counts.champions} champions, ${manifest.counts.abilities} abilities, ${manifest.counts.skins} skins, ${manifest.counts.items} items.`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
