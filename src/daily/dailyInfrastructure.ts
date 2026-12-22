import { GAMEPLAY_CONFIG } from '../config/gameplay';
import type { DatasetManifest } from '../types/dataset';
import type { QuizCategoryId, QuizQuestion } from '../types/quiz';
import { defaultMinigameRegistry, type MinigameRegistry } from '../engine/minigameRegistry';

export interface BerlinWallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export interface DailyChallengeSlot {
  category: QuizCategoryId;
  questionCount: number;
  seed: string;
  availability: 'ready' | 'foundation' | 'blocked-dependency';
}

export interface DailyChallengeRecord {
  dailyDateKey: string;
  challengeVersion: string;
  scoringVersion: string;
  patchVersion: string;
  generatorVersion: string;
  datasetHash: string;
  publishedAt: string;
  resetAtUtc: string;
  frozen: true;
  slots: DailyChallengeSlot[];
  questionsByCategory: Partial<Record<QuizCategoryId, QuizQuestion[]>>;
}

const berlinFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: GAMEPLAY_CONFIG.daily.timezone,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

export function getBerlinWallClock(date: Date): BerlinWallClock {
  const parts = berlinFormatter.formatToParts(date);
  const lookup = (type: Intl.DateTimeFormatPartTypes): number => {
    const part = parts.find((p) => p.type === type);
    return Number(part?.value ?? '0');
  };

  return {
    year: lookup('year'),
    month: lookup('month'),
    day: lookup('day'),
    hour: lookup('hour'),
    minute: lookup('minute'),
    second: lookup('second'),
  };
}

function formatDateKey(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftCalendarDate(year: number, month: number, day: number, deltaDays: number): {
  year: number;
  month: number;
  day: number;
} {
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays, 12, 0, 0));
  return {
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  };
}

/**
 * Resolves the active daily challenge date key (`YYYY-MM-DD`) in `Europe/Berlin`,
 * where each challenge day resets at 03:00 local wall-clock time.
 */
export function getDailyDateKey(now: Date = new Date()): string {
  const wall = getBerlinWallClock(now);
  if (wall.hour < GAMEPLAY_CONFIG.daily.resetHour) {
    const prev = shiftCalendarDate(wall.year, wall.month, wall.day, -1);
    return formatDateKey(prev.year, prev.month, prev.day);
  }
  return formatDateKey(wall.year, wall.month, wall.day);
}

/**
 * Converts a `Europe/Berlin` wall-clock date/time into the exact UTC `Date` instant,
 * handling CET/CEST daylight-saving transitions accurately.
 */
export function berlinWallClockToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
): Date {
  const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  let guessMs = targetAsUtc;

  for (let i = 0; i < 2; i++) {
    const observed = getBerlinWallClock(new Date(guessMs));
    const observedAsUtc = Date.UTC(
      observed.year,
      observed.month - 1,
      observed.day,
      observed.hour,
      observed.minute,
      observed.second,
    );
    guessMs += targetAsUtc - observedAsUtc;
  }

  return new Date(guessMs);
}

/**
 * Returns the exact UTC instant of the next 03:00 `Europe/Berlin` daily reset.
 */
export function getNextDailyResetInstant(now: Date = new Date()): Date {
  const currentKey = getDailyDateKey(now);
  const [yStr, mStr, dStr] = currentKey.split('-');
  const nextCal = shiftCalendarDate(Number(yStr), Number(mStr), Number(dStr), 1);
  return berlinWallClockToUtc(
    nextCal.year,
    nextCal.month,
    nextCal.day,
    GAMEPLAY_CONFIG.daily.resetHour,
    GAMEPLAY_CONFIG.daily.resetMinute,
    0,
  );
}

export function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function createSeededRng(seedInput: string): () => number {
  let state = fnv1aHash(seedInput) || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function deriveChallengeSeed(
  dailyDateKey: string,
  challengeVersion: string,
  category: QuizCategoryId,
): string {
  return `${dailyDateKey}::${challengeVersion}::${category}`;
}

export function buildChallengeVersion(
  patchVersion: string,
  generatorVersion: string,
  datasetHash: string,
): string {
  return `${patchVersion}|${generatorVersion}|${datasetHash.slice(0, 8)}`;
}

export function createDailyChallengeRecord(
  dailyDateKey: string,
  manifest: DatasetManifest,
  registry: MinigameRegistry = defaultMinigameRegistry,
  publishedAt = new Date().toISOString(),
): DailyChallengeRecord {
  const generatorVersion = GAMEPLAY_CONFIG.challengeGeneratorVersion;
  const challengeVersion = buildChallengeVersion(
    manifest.patchVersion,
    generatorVersion,
    manifest.datasetHash,
  );

  const slots: DailyChallengeSlot[] = registry.listAll().map((def) => ({
    category: def.id,
    questionCount: def.dailyQuestionCount,
    seed: deriveChallengeSeed(dailyDateKey, challengeVersion, def.id),
    availability: def.availability,
  }));

  const questionsByCategory: Partial<Record<QuizCategoryId, QuizQuestion[]>> = {};
  for (const slot of slots) {
    const def = registry.get(slot.category);
    if (!def || def.availability !== 'ready' || !def.generateQuestion) {
      continue;
    }
    const questions: QuizQuestion[] = [];
    const seenIds = new Set<string>();
    let attempt = 0;
    while (questions.length < slot.questionCount && attempt < slot.questionCount * 6) {
      const q = def.generateQuestion({
        seed: slot.seed,
        difficulty: 'normal',
        inputMode: def.supportsOpenAnswer ? 'open' : 'multiple-choice',
        questionIndex: attempt,
      });
      attempt += 1;
      const key = `${q.expectedAnswerId}::${q.prompt}`;
      if (!seenIds.has(key)) {
        seenIds.add(key);
        questions.push(q);
      }
    }
    questionsByCategory[slot.category] = questions;
  }

  const [yStr, mStr, dStr] = dailyDateKey.split('-');
  const nextCal = shiftCalendarDate(Number(yStr), Number(mStr), Number(dStr), 1);
  const resetAtUtc = berlinWallClockToUtc(
    nextCal.year,
    nextCal.month,
    nextCal.day,
    GAMEPLAY_CONFIG.daily.resetHour,
    GAMEPLAY_CONFIG.daily.resetMinute,
    0,
  ).toISOString();

  return {
    dailyDateKey,
    challengeVersion,
    scoringVersion: '1.0.0',
    patchVersion: manifest.patchVersion,
    generatorVersion,
    datasetHash: manifest.datasetHash,
    publishedAt,
    resetAtUtc,
    frozen: true,
    slots,
    questionsByCategory,
  };
}

/**
 * Preserves previously published daily challenges unchanged even if the patch or generator updates.
 */
export function resolveDailyChallengeWithArchive(
  dailyDateKey: string,
  archive: Record<string, DailyChallengeRecord>,
  manifest: DatasetManifest,
  registry: MinigameRegistry = defaultMinigameRegistry,
): { record: DailyChallengeRecord; archive: Record<string, DailyChallengeRecord>; wasCreated: boolean } {
  const existing = archive[dailyDateKey];
  if (existing && existing.frozen) {
    return { record: existing, archive, wasCreated: false };
  }

  const created = createDailyChallengeRecord(dailyDateKey, manifest, registry);
  return {
    record: created,
    archive: {
      ...archive,
      [dailyDateKey]: created,
    },
    wasCreated: true,
  };
}
