import { getChampions } from '../data/datasetLoader';
import type { NormalizedChampion } from '../types/dataset';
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

export type AbilityQuestionVariant =
  | 'champion-from-icon'
  | 'champion-from-name'
  | 'champion-from-description'
  | 'ability-from-icon';

export interface EligibleAbilityEntry {
  champion: NormalizedChampion;
  slot: 'Passive' | 'Q' | 'W' | 'E' | 'R';
  abilityName: string;
  cleanedDescription: string;
  imageUrl: string;
  isNameUnique: boolean;
  hasSafeDescription: boolean;
}

export interface AbilityPoolAudit {
  totalRawAbilities: number;
  eligibleEntries: EligibleAbilityEntry[];
  rejectedUnresolvedVars: number;
  rejectedDuplicateNames: number;
  rejectedEmptyOrSpoilerOnly: number;
}

let cachedAudit: AbilityPoolAudit | null = null;

export function getAbilityPoolAudit(): AbilityPoolAudit {
  if (cachedAudit) {
    return cachedAudit;
  }

  const champions = getChampions();
  const nameCounts = new Map<string, number>();

  for (const champ of champions) {
    const pName = champ.passive.name.trim().toLowerCase();
    nameCounts.set(pName, (nameCounts.get(pName) ?? 0) + 1);
    for (const spell of champ.spells) {
      const sName = spell.name.trim().toLowerCase();
      nameCounts.set(sName, (nameCounts.get(sName) ?? 0) + 1);
    }
  }

  const eligibleEntries: EligibleAbilityEntry[] = [];
  let totalRawAbilities = 0;
  let rejectedUnresolvedVars = 0;
  let rejectedDuplicateNames = 0;
  let rejectedEmptyOrSpoilerOnly = 0;

  const inspectCandidate = (
    champion: NormalizedChampion,
    slot: 'Passive' | 'Q' | 'W' | 'E' | 'R',
    abilityName: string,
    rawDescription: string,
    imageUrl: string,
  ) => {
    totalRawAbilities += 1;
    const isNameUnique = (nameCounts.get(abilityName.trim().toLowerCase()) ?? 0) === 1;
    if (!isNameUnique) {
      rejectedDuplicateNames += 1;
    }

    const unresolved = hasUnresolvedVariables(rawDescription);
    if (unresolved) {
      rejectedUnresolvedVars += 1;
    }

    const stripped = stripAnswerSpoilers(rawDescription, [
      champion.name,
      champion.id,
      abilityName,
    ]);
    const meaningfulLength = stripped.replace(/\[REDACTED\]/g, '').trim().length;
    const hasSafeDescription = !unresolved && meaningfulLength >= 20;

    if (!unresolved && !hasSafeDescription) {
      rejectedEmptyOrSpoilerOnly += 1;
    }

    if (imageUrl.startsWith('https://')) {
      eligibleEntries.push({
        champion,
        slot,
        abilityName,
        cleanedDescription: stripped,
        imageUrl,
        isNameUnique,
        hasSafeDescription,
      });
    }
  };

  for (const champ of champions) {
    inspectCandidate(
      champ,
      'Passive',
      champ.passive.name,
      champ.passive.description,
      champ.passive.imageUrl,
    );
    for (const spell of champ.spells) {
      inspectCandidate(champ, spell.slot, spell.name, spell.description, spell.imageUrl);
    }
  }

  cachedAudit = {
    totalRawAbilities,
    eligibleEntries,
    rejectedUnresolvedVars,
    rejectedDuplicateNames,
    rejectedEmptyOrSpoilerOnly,
  };
  return cachedAudit;
}

export function generateAbilityQuestion(ctx: MinigameGenerationContext): QuizQuestion {
  const audit = getAbilityPoolAudit();
  const rng = makeRng(`${ctx.seed}::abilities::${ctx.questionIndex}`);

  const variants: AbilityQuestionVariant[] =
    ctx.difficulty === 'easy'
      ? ['champion-from-icon', 'ability-from-icon']
      : ['champion-from-icon', 'champion-from-name', 'champion-from-description', 'ability-from-icon'];

  const variant = pickOne(variants, rng);

  let pool = audit.eligibleEntries;
  if (ctx.difficulty === 'easy') {
    pool = pool.filter((e) => e.slot !== 'Passive');
  }
  if (variant === 'champion-from-name' || variant === 'ability-from-icon') {
    pool = pool.filter(
      (e) =>
        e.isNameUnique &&
        !e.abilityName.toLowerCase().includes(e.champion.name.toLowerCase()),
    );
  }
  if (variant === 'champion-from-description') {
    pool = pool.filter((e) => e.hasSafeDescription);
  }

  const target = pickOne(pool, rng);
  const champions = getChampions();

  const buildChampionOptions = (): AnswerOption[] => {
    const distractors = pickDistinct(
      champions.filter((c) => c.id !== target.champion.id),
      3,
      rng,
    );
    return shuffleDeterministic([target.champion, ...distractors], rng).map((c) => ({
      id: c.id,
      label: c.name,
      imageUrl: c.portraitUrl,
      subtitle: c.tags.join(', '),
    }));
  };

  const buildAbilityOptions = (): AnswerOption[] => {
    const distractors = pickDistinct(
      audit.eligibleEntries.filter(
        (e) => e.abilityName !== target.abilityName && e.isNameUnique,
      ),
      3,
      rng,
    );
    return shuffleDeterministic([target, ...distractors], rng).map((e) => ({
      id: e.abilityName,
      label: e.abilityName,
      subtitle: e.slot === 'Passive' ? 'Passive Ability' : `${e.slot} Ability`,
    }));
  };

  const baseHints = [
    {
      level: 1,
      label: 'Hint 1 · Ability Slot',
      content:
        target.slot === 'Passive'
          ? 'This is a Passive ability.'
          : `This is a ${target.slot} ability.`,
    },
    {
      level: 2,
      label: 'Hint 2 · Champion Class',
      content: `Champion roles: ${target.champion.tags.join(', ')} (${target.champion.partype || 'No resource'})`,
    },
    {
      level: 3,
      label: 'Hint 3 · First Letter',
      content:
        variant === 'ability-from-icon'
          ? `Ability starts with "${target.abilityName.slice(0, 1)}" (${target.champion.name})`
          : `Champion starts with "${target.champion.name.slice(0, 1)}" · Ability: "${target.abilityName}"`,
    },
  ];

  if (variant === 'champion-from-icon') {
    return {
      id: `abilities-v1-icon-champ-${target.champion.id}-${target.slot}-${ctx.questionIndex}`,
      category: 'abilities',
      difficulty: ctx.difficulty,
      prompt: 'Which champion owns this ability icon?',
      mediaUrl: target.imageUrl,
      inputMode: ctx.inputMode,
      ...(ctx.inputMode === 'multiple-choice' ? { options: buildChampionOptions() } : {}),
      hints: baseHints,
      expectedAnswerId: target.champion.id,
      expectedAnswerLabel: target.champion.name,
      acceptedAliases: [target.champion.id],
      metadata: {
        generatorVersion: 'abilities-v1',
        variant,
        slot: target.slot,
        abilityName: target.abilityName,
      },
    };
  }

  if (variant === 'champion-from-name') {
    return {
      id: `abilities-v1-name-champ-${target.champion.id}-${target.slot}-${ctx.questionIndex}`,
      category: 'abilities',
      difficulty: ctx.difficulty,
      prompt: `Which champion has the ability "${target.abilityName}"?`,
      inputMode: ctx.inputMode,
      ...(ctx.inputMode === 'multiple-choice' ? { options: buildChampionOptions() } : {}),
      hints: [
        baseHints[0]!,
        baseHints[1]!,
        {
          level: 3,
          label: 'Hint 3 · Champion Name Clue',
          content: `Starts with "${target.champion.name.slice(0, 1)}" (${target.champion.name.length} characters)`,
        },
      ],
      expectedAnswerId: target.champion.id,
      expectedAnswerLabel: target.champion.name,
      acceptedAliases: [target.champion.id],
      metadata: {
        generatorVersion: 'abilities-v1',
        variant,
        slot: target.slot,
        abilityName: target.abilityName,
      },
    };
  }

  if (variant === 'champion-from-description') {
    return {
      id: `abilities-v1-desc-champ-${target.champion.id}-${target.slot}-${ctx.questionIndex}`,
      category: 'abilities',
      difficulty: ctx.difficulty,
      prompt: 'Which champion has this ability description?',
      subtitle: target.cleanedDescription,
      inputMode: ctx.inputMode,
      ...(ctx.inputMode === 'multiple-choice' ? { options: buildChampionOptions() } : {}),
      hints: baseHints,
      expectedAnswerId: target.champion.id,
      expectedAnswerLabel: target.champion.name,
      acceptedAliases: [target.champion.id],
      metadata: {
        generatorVersion: 'abilities-v1',
        variant,
        slot: target.slot,
        abilityName: target.abilityName,
      },
    };
  }

  // ability-from-icon
  return {
    id: `abilities-v1-icon-ability-${target.champion.id}-${target.slot}-${ctx.questionIndex}`,
    category: 'abilities',
    difficulty: ctx.difficulty,
    prompt: `What is the name of this ${target.champion.name} ability?`,
    mediaUrl: target.imageUrl,
    inputMode: 'multiple-choice',
    options: buildAbilityOptions(),
    hints: [
      baseHints[0]!,
      {
        level: 2,
        label: 'Hint 2 · Ability Summary',
        content: target.hasSafeDescription
          ? target.cleanedDescription.slice(0, 140)
          : `Owned by ${target.champion.name} (${target.champion.title})`,
      },
      baseHints[2]!,
    ],
    expectedAnswerId: target.abilityName,
    expectedAnswerLabel: target.abilityName,
    metadata: {
      generatorVersion: 'abilities-v1',
      variant,
      slot: target.slot,
      championId: target.champion.id,
    },
  };
}

export const abilitiesMinigame: MinigameDefinition = {
  id: 'abilities',
  name: 'Abilities',
  shortDescription: 'Identify champions or abilities from icons, names, and descriptions.',
  availability: 'ready',
  availabilityNote: 'Supports Q/W/E/R and Passive abilities with spoiler & variable filtering.',
  supportsOpenAnswer: true,
  supportsMultipleChoice: true,
  dailyQuestionCount: 3,
  generateQuestion: generateAbilityQuestion,
};
