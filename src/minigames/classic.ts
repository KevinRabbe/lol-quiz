import {
  getChampionById,
  getChampionMetadata,
  getChampions,
} from '../data/datasetLoader';
import type { NormalizedChampion } from '../types/dataset';
import type {
  MinigameDefinition,
  MinigameGenerationContext,
  QuizQuestion,
} from '../types/quiz';
import { makeRng, pickOne } from './helpers';

export type MatchStatus = 'exact' | 'partial' | 'incorrect';
export type YearDirection = 'exact' | 'higher' | 'lower';

export interface ClassicAttributeComparison<T> {
  value: T;
  status: MatchStatus;
}

export interface ClassicYearComparison {
  value: number;
  status: MatchStatus;
  direction: YearDirection;
}

export interface ClassicGuessRow {
  championId: string;
  championName: string;
  portraitUrl: string;
  tags: ClassicAttributeComparison<string[]>;
  positions: ClassicAttributeComparison<string[]>;
  region: ClassicAttributeComparison<string>;
  resource: ClassicAttributeComparison<string>;
  attackType: ClassicAttributeComparison<'Melee' | 'Ranged'>;
  releaseYear: ClassicYearComparison;
  isTarget: boolean;
}

export function getEligibleClassicChampions(): NormalizedChampion[] {
  return getChampions().filter((champ) => Boolean(getChampionMetadata(champ.id)));
}

function compareStringSets(guess: readonly string[], target: readonly string[]): MatchStatus {
  const gSet = new Set(guess.map((v) => v.toLowerCase()));
  const tSet = new Set(target.map((v) => v.toLowerCase()));

  if (gSet.size === tSet.size && [...gSet].every((v) => tSet.has(v))) {
    return 'exact';
  }
  if ([...gSet].some((v) => tSet.has(v))) {
    return 'partial';
  }
  return 'incorrect';
}

export function compareClassicGuess(
  guessChampionId: string,
  targetChampionId: string,
): ClassicGuessRow {
  const guessChamp = getChampionById(guessChampionId);
  const targetChamp = getChampionById(targetChampionId);
  const guessMeta = getChampionMetadata(guessChampionId);
  const targetMeta = getChampionMetadata(targetChampionId);

  if (!guessChamp || !targetChamp || !guessMeta || !targetMeta) {
    throw new Error(
      `Missing Classic champion or metadata for guess="${guessChampionId}", target="${targetChampionId}"`,
    );
  }

  const guessResource = guessChamp.partype || 'None';
  const targetResource = targetChamp.partype || 'None';

  let direction: YearDirection = 'exact';
  if (guessMeta.releaseYear < targetMeta.releaseYear) {
    direction = 'higher';
  } else if (guessMeta.releaseYear > targetMeta.releaseYear) {
    direction = 'lower';
  }

  return {
    championId: guessChamp.id,
    championName: guessChamp.name,
    portraitUrl: guessChamp.portraitUrl,
    tags: {
      value: [...guessChamp.tags],
      status: compareStringSets(guessChamp.tags, targetChamp.tags),
    },
    positions: {
      value: [...guessMeta.positions],
      status: compareStringSets(guessMeta.positions, targetMeta.positions),
    },
    region: {
      value: guessMeta.region,
      status: guessMeta.region === targetMeta.region ? 'exact' : 'incorrect',
    },
    resource: {
      value: guessResource,
      status: guessResource.toLowerCase() === targetResource.toLowerCase() ? 'exact' : 'incorrect',
    },
    attackType: {
      value: guessMeta.attackType,
      status: guessMeta.attackType === targetMeta.attackType ? 'exact' : 'incorrect',
    },
    releaseYear: {
      value: guessMeta.releaseYear,
      status: direction === 'exact' ? 'exact' : 'incorrect',
      direction,
    },
    isTarget: guessChamp.id === targetChamp.id,
  };
}

export function generateClassicQuestion(ctx: MinigameGenerationContext): QuizQuestion {
  const pool = getEligibleClassicChampions();
  const rng = makeRng(`${ctx.seed}::classic::${ctx.questionIndex}`);
  const target = pickOne(pool, rng);
  const meta = getChampionMetadata(target.id);

  return {
    id: `classic-v1-${target.id}-${ctx.questionIndex}`,
    category: 'classic',
    difficulty: ctx.difficulty,
    prompt: 'Guess the Mystery Champion',
    subtitle: 'Compare attributes after each guess until you find the target.',
    inputMode: 'open',
    hints: [
      {
        level: 1,
        label: 'Hint 1 · Region & Resource',
        content: `Region: ${meta?.region ?? 'Unknown'} · Resource: ${target.partype || 'None'}`,
      },
      {
        level: 2,
        label: 'Hint 2 · Title & Passive',
        content: `Title: "${target.title}" · Passive: "${target.passive.name}"`,
      },
      {
        level: 3,
        label: 'Hint 3 · First Letter & Name Length',
        content: `Starts with "${target.name.slice(0, 1)}" (${target.name.length} characters)`,
      },
    ],
    expectedAnswerId: target.id,
    expectedAnswerLabel: target.name,
    acceptedAliases: [target.id],
    metadata: {
      generatorVersion: 'classic-v1',
      targetChampionId: target.id,
    },
  };
}

export const classicMinigame: MinigameDefinition = {
  id: 'classic',
  name: 'Classic',
  shortDescription: 'Wordle-style champion guessing with attribute comparisons.',
  availability: 'ready',
  availabilityNote: '171 champions with verified Riot Data Dragon + Meraki Analytics metadata.',
  supportsOpenAnswer: true,
  supportsMultipleChoice: false,
  dailyQuestionCount: 1,
  generateQuestion: generateClassicQuestion,
};
