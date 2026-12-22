import { CURATED_LORE_QUESTIONS } from '../data/curatedLore';
import {
  getChampionMetadata,
  getChampions,
} from '../data/datasetLoader';
import type {
  AnswerOption,
  MinigameDefinition,
  MinigameGenerationContext,
  QuizQuestion,
} from '../types/quiz';
import {
  hasUnresolvedVariables,
  makeRng,
  pickDistinct,
  pickOne,
  shuffleDeterministic,
  stripAnswerSpoilers,
} from './helpers';

export type LoreVariant = 'curated-universe' | 'champion-title' | 'champion-bio' | 'champion-region';

const ALL_REGIONS = [
  'Demacia',
  'Noxus',
  'Ionia',
  'Piltover',
  'Zaun',
  'Freljord',
  'Shurima',
  'Shadow Isles',
  'Bilgewater',
  'Targon',
  'Void',
  'Bandle City',
  'Ixtal',
  'Runeterra',
];

export function generateLoreQuestion(ctx: MinigameGenerationContext): QuizQuestion {
  const champions = getChampions();
  const rng = makeRng(`${ctx.seed}::lore::${ctx.questionIndex}`);

  const variant = pickOne<LoreVariant>(
    ['curated-universe', 'champion-title', 'champion-bio', 'champion-region'],
    rng,
  );

  if (variant === 'curated-universe') {
    const filtered = CURATED_LORE_QUESTIONS.filter((q) => q.difficulty === ctx.difficulty);
    const pool = filtered.length > 0 ? filtered : CURATED_LORE_QUESTIONS;
    const picked = pickOne(pool, rng);
    const shuffledOptions = shuffleDeterministic(picked.options, rng);

    return {
      id: `lore-v1-${picked.id}-${ctx.questionIndex}`,
      category: 'lore',
      difficulty: ctx.difficulty,
      prompt: picked.prompt,
      subtitle: `Canonical Universe Lore · ${picked.sourceAttribution}`,
      inputMode: 'multiple-choice',
      options: shuffledOptions.map((opt) => ({ id: opt, label: opt })),
      hints: [
        { level: 1, label: 'Hint 1 · Clue 1', content: picked.hints[0] },
        { level: 2, label: 'Hint 2 · Clue 2', content: picked.hints[1] },
        { level: 3, label: 'Hint 3 · Clue 3', content: picked.hints[2] },
      ],
      expectedAnswerId: picked.correctAnswer,
      expectedAnswerLabel: picked.correctAnswer,
      metadata: {
        generatorVersion: 'lore-v1',
        variant,
        canonStatus: picked.canonStatus,
        sourceAttribution: picked.sourceAttribution,
      },
    };
  }

  const buildChampionOptions = (targetId: string): AnswerOption[] => {
    const target = champions.find((c) => c.id === targetId)!;
    const distractors = pickDistinct(
      champions.filter((c) => c.id !== targetId),
      3,
      rng,
    );
    return shuffleDeterministic([target, ...distractors], rng).map((c) => ({
      id: c.id,
      label: c.name,
      imageUrl: c.portraitUrl,
      subtitle: c.tags.join(', '),
    }));
  };

  if (variant === 'champion-title') {
    const target = pickOne(champions, rng);
    const meta = getChampionMetadata(target.id);
    return {
      id: `lore-v1-title-${target.id}-${ctx.questionIndex}`,
      category: 'lore',
      difficulty: ctx.difficulty,
      prompt: `Which champion holds the title "${target.title}"?`,
      subtitle: 'Canonical Champion Title · Source: Riot Data Dragon',
      inputMode: ctx.inputMode,
      ...(ctx.inputMode === 'multiple-choice' ? { options: buildChampionOptions(target.id) } : {}),
      hints: [
        {
          level: 1,
          label: 'Hint 1 · Region & Role',
          content: `Region: ${meta?.region ?? 'Runeterra'} · Roles: ${target.tags.join(', ')}`,
        },
        {
          level: 2,
          label: 'Hint 2 · Passive',
          content: `Passive ability: "${target.passive.name}"`,
        },
        {
          level: 3,
          label: 'Hint 3 · First Letter',
          content: `Starts with "${target.name.slice(0, 1)}" (${target.name.length} characters)`,
        },
      ],
      expectedAnswerId: target.id,
      expectedAnswerLabel: target.name,
      acceptedAliases: [target.id],
      metadata: {
        generatorVersion: 'lore-v1',
        variant,
        sourceAttribution: 'Riot Data Dragon',
      },
    };
  }

  if (variant === 'champion-region') {
    const eligibleWithRegion = champions.filter((c) => Boolean(getChampionMetadata(c.id)));
    const target = pickOne(eligibleWithRegion, rng);
    const meta = getChampionMetadata(target.id)!;
    const distractorRegions = pickDistinct(
      ALL_REGIONS.filter((r) => r !== meta.region),
      3,
      rng,
    );
    const regionOptions = shuffleDeterministic([meta.region, ...distractorRegions], rng).map(
      (r) => ({ id: r, label: r }),
    );

    return {
      id: `lore-v1-region-${target.id}-${ctx.questionIndex}`,
      category: 'lore',
      difficulty: ctx.difficulty,
      prompt: `Which Runeterra region is ${target.name} primarily associated with?`,
      subtitle: `${target.title} · Source: Meraki Analytics / Riot Universe`,
      mediaUrl: target.portraitUrl,
      inputMode: 'multiple-choice',
      options: regionOptions,
      hints: [
        {
          level: 1,
          label: 'Hint 1 · Biography Excerpt',
          content: stripAnswerSpoilers(target.blurb, [target.name, target.id]).slice(0, 140),
        },
        {
          level: 2,
          label: 'Hint 2 · Roles',
          content: `Classes: ${target.tags.join(', ')}`,
        },
        {
          level: 3,
          label: 'Hint 3 · First Letter of Region',
          content: `Region starts with "${meta.region.slice(0, 1)}"`,
        },
      ],
      expectedAnswerId: meta.region,
      expectedAnswerLabel: meta.region,
      metadata: {
        generatorVersion: 'lore-v1',
        variant,
        sourceAttribution: 'Meraki Analytics / Riot Universe',
      },
    };
  }

  // champion-bio
  const bioPool = champions.filter((c) => {
    if (!c.lore || hasUnresolvedVariables(c.lore)) return false;
    const stripped = stripAnswerSpoilers(c.lore, [c.name, c.id]);
    return stripped.replace(/\[REDACTED\]/g, '').trim().length >= 50;
  });
  const target = pickOne(bioPool, rng);
  const meta = getChampionMetadata(target.id);
  const excerpt = stripAnswerSpoilers(target.lore, [target.name, target.id]).slice(0, 260);

  return {
    id: `lore-v1-bio-${target.id}-${ctx.questionIndex}`,
    category: 'lore',
    difficulty: ctx.difficulty,
    prompt: 'Which champion is described in this canonical biography excerpt?',
    subtitle: `${excerpt}...`,
    inputMode: ctx.inputMode,
    ...(ctx.inputMode === 'multiple-choice' ? { options: buildChampionOptions(target.id) } : {}),
    hints: [
      {
        level: 1,
        label: 'Hint 1 · Region & Role',
        content: `Region: ${meta?.region ?? 'Runeterra'} · Roles: ${target.tags.join(', ')}`,
      },
      {
        level: 2,
        label: 'Hint 2 · Title',
        content: `Title: "${target.title}"`,
      },
      {
        level: 3,
        label: 'Hint 3 · First Letter',
        content: `Starts with "${target.name.slice(0, 1)}" (${target.name.length} characters)`,
      },
    ],
    expectedAnswerId: target.id,
    expectedAnswerLabel: target.name,
    acceptedAliases: [target.id],
    metadata: {
      generatorVersion: 'lore-v1',
      variant,
      sourceAttribution: 'Riot Data Dragon',
    },
  };
}

export const loreMinigame: MinigameDefinition = {
  id: 'lore',
  name: 'Lore',
  shortDescription: 'Canonical questions on champion bios, regions, factions, and relationships.',
  availability: 'ready',
  availabilityNote: 'Uses Data Dragon bios, Meraki regions, and curated canonical Universe lore.',
  supportsOpenAnswer: true,
  supportsMultipleChoice: true,
  dailyQuestionCount: 3,
  generateQuestion: generateLoreQuestion,
};
