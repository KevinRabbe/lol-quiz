import { describe, expect, it } from 'vitest';
import {
  getChampionById,
  getChampions,
  getDatasetManifest,
  getItems,
  searchChampions,
} from '../src/data/datasetLoader';
import { validateNormalizedDataset } from '../src/data/ddragonNormalizer';

describe('Data Dragon Normalized Dataset', () => {
  it('passes full schema and integrity validation on actual synced data', () => {
    const manifest = getDatasetManifest();
    const champions = [...getChampions()];
    const items = [...getItems()];

    const result = validateNormalizedDataset({ manifest, champions, items });
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(champions.length).toBeGreaterThanOrEqual(140);
    expect(items.length).toBeGreaterThanOrEqual(100);
  });

  it('includes complete abilities, passive, stats, lore, and skins for champions', () => {
    const ahri = getChampionById('Ahri');
    expect(ahri).toBeDefined();
    expect(ahri?.spells).toHaveLength(4);
    expect(ahri?.passive.name.length).toBeGreaterThan(0);
    expect(ahri?.lore.length).toBeGreaterThan(20);
    expect(ahri?.skins.length).toBeGreaterThan(1);
    expect(ahri?.stats.movespeed).toBeGreaterThan(0);
  });

  it('supports punctuation-insensitive champion autocomplete search', () => {
    const kaisa = searchChampions('kaisa', 5);
    expect(kaisa[0]?.id).toBe('Kaisa');

    const leeSin = searchChampions('leesin', 5);
    expect(leeSin[0]?.id).toBe('LeeSin');
  });
});
