import { describe, expect, it } from 'vitest';
import {
  buildFeedbackReport,
  createDefaultPersistedState,
  loadPersistedState,
  migratePersistedState,
  savePersistedState,
  STORAGE_KEY,
} from '../src/persistence/storage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('Versioned Local Persistence', () => {
  it('saves and reloads state cleanly', () => {
    const storage = createMemoryStorage();
    const initial = createDefaultPersistedState();
    initial.preferences.presentationMode = true;
    initial.dailyStats.dailyStreak = 4;
    initial.freePlayStats.sessionsCompleted = 7;

    savePersistedState(initial, storage);
    const loaded = loadPersistedState(storage);

    expect(loaded.preferences.presentationMode).toBe(true);
    expect(loaded.dailyStats.dailyStreak).toBe(4);
    expect(loaded.freePlayStats.sessionsCompleted).toBe(7);
  });

  it('recovers gracefully from corrupted storage or unknown schema versions', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, '{not valid json');
    const fromCorrupt = loadPersistedState(storage);
    expect(fromCorrupt.schemaVersion).toBe(2);

    const fromV1 = migratePersistedState({
      schemaVersion: 1,
      dailyStats: { dailyStreak: 3 },
    });
    expect(fromV1.schemaVersion).toBe(2);
    expect(fromV1.dailyStats.dailyStreak).toBe(3);
    expect(fromV1.dailyStats.dailyProgressByDate).toEqual({});

    const fromUnknownVersion = migratePersistedState({ schemaVersion: 999 });
    expect(fromUnknownVersion.schemaVersion).toBe(2);
    expect(fromUnknownVersion.dailyStats.dailyStreak).toBe(0);
  });

  it('builds a structured exportable feedback report', () => {
    const state = createDefaultPersistedState();
    const report = buildFeedbackReport({
      patchVersion: '16.24.1',
      category: 'ux',
      summary: 'Font size check',
      details: 'Tested on 1080p Discord share',
      state,
    });

    expect(report.reportVersion).toBe(1);
    expect(report.patchVersion).toBe('16.24.1');
    expect(report.category).toBe('ux');
    expect(report.summary).toBe('Font size check');
  });
});
