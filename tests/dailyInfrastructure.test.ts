import { describe, expect, it } from 'vitest';
import {
  createDailyChallengeRecord,
  createSeededRng,
  getDailyDateKey,
  getNextDailyResetInstant,
  resolveDailyChallengeWithArchive,
} from '../src/daily/dailyInfrastructure';
import { getDatasetManifest } from '../src/data/datasetLoader';

describe('Daily Challenge Infrastructure (Europe/Berlin 03:00)', () => {
  it('rolls over at 03:00 Europe/Berlin on standard CET winter days', () => {
    // 2026-01-15 02:59:59 CET (UTC+1) === 01:59:59Z
    const beforeReset = new Date('2026-01-15T01:59:59Z');
    // 2026-01-15 03:00:00 CET (UTC+1) === 02:00:00Z
    const atReset = new Date('2026-01-15T02:00:00Z');

    expect(getDailyDateKey(beforeReset)).toBe('2026-01-14');
    expect(getDailyDateKey(atReset)).toBe('2026-01-15');
  });

  it('handles spring-forward DST transition (2026-03-29: 02:00 CET -> 03:00 CEST)', () => {
    // 2026-03-29 01:59:59 CET === 00:59:59Z (before 03:00)
    const beforeSpring = new Date('2026-03-29T00:59:59Z');
    // 2026-03-29 03:00:00 CEST === 01:00:00Z (at 03:00)
    const atSpringReset = new Date('2026-03-29T01:00:00Z');

    expect(getDailyDateKey(beforeSpring)).toBe('2026-03-28');
    expect(getDailyDateKey(atSpringReset)).toBe('2026-03-29');

    const nextReset = getNextDailyResetInstant(beforeSpring);
    expect(nextReset.toISOString()).toBe('2026-03-29T01:00:00.000Z');
  });

  it('handles fall-back DST transition (2026-10-25: 03:00 CEST -> 02:00 CET)', () => {
    // 2026-10-25 02:59:59 CET (second 02:59) === 01:59:59Z
    const beforeFallReset = new Date('2026-10-25T01:59:59Z');
    // 2026-10-25 03:00:00 CET === 02:00:00Z
    const atFallReset = new Date('2026-10-25T02:00:00Z');

    expect(getDailyDateKey(beforeFallReset)).toBe('2026-10-24');
    expect(getDailyDateKey(atFallReset)).toBe('2026-10-25');

    const nextReset = getNextDailyResetInstant(beforeFallReset);
    expect(nextReset.toISOString()).toBe('2026-10-25T02:00:00.000Z');
  });

  it('produces identical PRNG sequences for the same seed', () => {
    const rngA = createSeededRng('2026-12-22::16.24.1|1.0.0|abcd::classic');
    const rngB = createSeededRng('2026-12-22::16.24.1|1.0.0|abcd::classic');

    const seqA = [rngA(), rngA(), rngA(), rngA()];
    const seqB = [rngB(), rngB(), rngB(), rngB()];
    expect(seqA).toEqual(seqB);
  });

  it('preserves frozen historical challenges when patch or dataset changes', () => {
    const manifestV1 = getDatasetManifest();
    const oldRecord = createDailyChallengeRecord('2026-12-20', manifestV1, undefined, '2026-12-20T03:00:00Z');
    const archive = { '2026-12-20': oldRecord };

    const manifestV2 = {
      ...manifestV1,
      patchVersion: '99.1.1',
      datasetHash: 'ffffffffffffffffffffffffffffffff',
    };

    const resolved = resolveDailyChallengeWithArchive('2026-12-20', archive, manifestV2);
    expect(resolved.wasCreated).toBe(false);
    expect(resolved.record.patchVersion).toBe(manifestV1.patchVersion);
    expect(resolved.record.datasetHash).toBe(manifestV1.datasetHash);
  });
});
