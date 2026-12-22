import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import {
  createDailyChallengeRecord,
  getDailyDateKey,
  type DailyChallengeRecord,
} from '../src/daily/dailyInfrastructure.ts';
import type { DatasetManifest } from '../src/types/dataset.ts';

async function main(): Promise<void> {
  const manifestRaw = await readFile(
    resolve(process.cwd(), 'src/data/generated/manifest.json'),
    'utf8',
  );
  const manifest = JSON.parse(manifestRaw) as DatasetManifest;
  const dateKey = process.argv[2] ?? getDailyDateKey(new Date());

  const outDir = resolve(process.cwd(), 'public/daily-archive');
  await mkdir(outDir, { recursive: true });

  const challengePath = resolve(outDir, `${dateKey}.json`);
  let existing: DailyChallengeRecord | null = null;
  try {
    const raw = await readFile(challengePath, 'utf8');
    existing = JSON.parse(raw) as DailyChallengeRecord;
  } catch {
    existing = null;
  }

  if (existing?.frozen) {
    console.log(`Daily challenge ${dateKey} is already frozen and preserved.`);
    return;
  }

  const record = createDailyChallengeRecord(dateKey, manifest);
  await writeFile(challengePath, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  console.log(`Published frozen daily challenge for ${dateKey} (patch ${manifest.patchVersion}).`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
