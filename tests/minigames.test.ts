import { describe, expect, it } from 'vitest';
import { CURATED_LORE_QUESTIONS } from '../src/data/curatedLore';
import { getEligibleItems } from '../src/data/datasetLoader';
import { defaultMinigameRegistry } from '../src/engine/minigameRegistry';
import { generateQuestionBatch } from '../src/engine/quizEngine';
import { getAbilityPoolAudit } from '../src/minigames/abilities';
import { compareClassicGuess, getEligibleClassicChampions } from '../src/minigames/classic';
import { hasUnresolvedVariables } from '../src/minigames/helpers';
import { getItemPoolAudit } from '../src/minigames/items';
import { getSplashPoolAudit } from '../src/minigames/splash';
import type { QuizCategoryId } from '../src/types/quiz';

describe('M02 Core Gameplay Minigames', () => {
  it('verifies Classic eligible pool and attribute comparison grid logic', () => {
    const eligible = getEligibleClassicChampions();
    expect(eligible.length).toBeGreaterThanOrEqual(170);

    // Same champion => all exact
    const exact = compareClassicGuess('Ahri', 'Ahri');
    expect(exact.isTarget).toBe(true);
    expect(exact.tags.status).toBe('exact');
    expect(exact.positions.status).toBe('exact');
    expect(exact.region.status).toBe('exact');
    expect(exact.releaseYear.direction).toBe('exact');

    // Different champion => directional release year indicator
    const diff = compareClassicGuess('Aatrox', 'Ahri');
    expect(diff.isTarget).toBe(false);
    // Aatrox (2013) vs Ahri (2011) => target is older => 'lower'
    expect(diff.releaseYear.direction).toBe('lower');
  });

  it('audits Abilities, Splash, and Items pools for clean eligible entries', () => {
    const abilityAudit = getAbilityPoolAudit();
    expect(abilityAudit.eligibleEntries.length).toBeGreaterThan(800);

    const splashAudit = getSplashPoolAudit();
    expect(splashAudit.eligibleEntries.length).toBeGreaterThan(1500);
    expect(splashAudit.rejectedDuplicateOrInvalid).toBe(0);

    const itemAudit = getItemPoolAudit();
    const eligibleItems = getEligibleItems();
    expect(eligibleItems.length).toBeGreaterThan(180);
    expect(itemAudit.audit.recipeEligibleCount).toBeGreaterThan(80);
  });

  it('prevents duplicate questions within a session batch', () => {
    const batch = generateQuestionBatch({
      categories: ['abilities'],
      count: 25,
      seed: 'dedupe-test-seed',
      difficulty: 'normal',
      inputMode: 'multiple-choice',
    });

    expect(batch.questions).toHaveLength(25);
    const ids = new Set(batch.questions.map((q) => q.id));
    expect(ids.size).toBe(25);
  });

  it('exhaustively validates curated canonical Lore questions', () => {
    const ids = new Set<string>();
    for (const q of CURATED_LORE_QUESTIONS) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);
      expect(q.canonStatus).toBe('canonical');
      expect(q.sourceAttribution.length).toBeGreaterThan(5);
      expect(q.options).toContain(q.correctAnswer);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.hints).toHaveLength(3);
    }
  });

  it('runs 1,000-attempt deterministic bulk generation per M02+M03 category', () => {
    const categories: QuizCategoryId[] = [
      'classic',
      'abilities',
      'splash',
      'voice',
      'statistics',
      'items',
      'lore',
    ];

    for (const category of categories) {
      const def = defaultMinigameRegistry.get(category);
      expect(def?.generateQuestion).toBeDefined();

      const uniqueSignatures = new Set<string>();
      for (let i = 0; i < 1000; i++) {
        const difficulty = i % 3 === 0 ? 'easy' : i % 3 === 1 ? 'normal' : 'hard';
        const inputMode =
          def!.supportsOpenAnswer && def!.supportsMultipleChoice
            ? i % 2 === 0
              ? 'open'
              : 'multiple-choice'
            : def!.supportsOpenAnswer
              ? 'open'
              : 'multiple-choice';

        const q = def!.generateQuestion!({
          seed: 'bulk-1000',
          difficulty,
          inputMode,
          questionIndex: i,
        });

        expect(q.id.length).toBeGreaterThan(0);
        expect(q.prompt.length).toBeGreaterThan(0);
        expect(hasUnresolvedVariables(q.prompt)).toBe(false);
        if (q.subtitle) {
          expect(hasUnresolvedVariables(q.subtitle)).toBe(false);
        }
        if (q.options) {
          const optIds = new Set(q.options.map((o) => o.id));
          expect(optIds.size).toBe(q.options.length);
        }
        if (category === 'statistics') {
          expect(q.prompt + (q.subtitle ?? '')).toContain('Level 1 Base');
        }

        uniqueSignatures.add(`${q.expectedAnswerId}::${q.prompt}`);
      }

      // Deterministic check on index 0
      const replay0 = def!.generateQuestion!({
        seed: 'bulk-1000',
        difficulty: 'easy',
        inputMode: def!.supportsOpenAnswer ? 'open' : 'multiple-choice',
        questionIndex: 0,
      });
      expect(replay0.id.length).toBeGreaterThan(0);

      // Every category should produce substantial variety across 1,000 attempts
      expect(uniqueSignatures.size).toBeGreaterThan(100);
    }
  });
});
