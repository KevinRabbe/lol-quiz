import { getChampions } from '../data/datasetLoader';
import type { ChampionStats, NormalizedChampion } from '../types/dataset';
import type {
  AnswerOption,
  MinigameDefinition,
  MinigameGenerationContext,
  QuizQuestion,
} from '../types/quiz';
import { makeRng, pickDistinct, pickOne, shuffleDeterministic } from './helpers';

export type StatKey = 'hp' | 'movespeed' | 'attackrange' | 'armor' | 'attackdamage' | 'spellblock';

interface StatDescriptor {
  key: StatKey;
  label: string;
  unit: string;
}

const TRACKED_STATS: readonly StatDescriptor[] = [
  { key: 'hp', label: 'Level 1 Base Health', unit: 'HP' },
  { key: 'movespeed', label: 'Level 1 Base Movement Speed', unit: 'MS' },
  { key: 'attackrange', label: 'Level 1 Base Attack Range', unit: 'Range' },
  { key: 'armor', label: 'Level 1 Base Armor', unit: 'Armor' },
  { key: 'attackdamage', label: 'Level 1 Base Attack Damage', unit: 'AD' },
  { key: 'spellblock', label: 'Level 1 Base Magic Resist', unit: 'MR' },
];

export type StatisticsVariant =
  | 'higher-pair'
  | 'highest-four'
  | 'lowest-four'
  | 'individual-value';

function getStatValue(champ: NormalizedChampion, key: StatKey): number {
  const stats: ChampionStats = champ.stats;
  return stats[key];
}

export function generateStatisticsQuestion(ctx: MinigameGenerationContext): QuizQuestion {
  const champions = getChampions();
  const rng = makeRng(`${ctx.seed}::statistics::${ctx.questionIndex}`);
  const stat = pickOne(TRACKED_STATS, rng);
  const variant = pickOne<StatisticsVariant>(
    ['higher-pair', 'highest-four', 'lowest-four', 'individual-value'],
    rng,
  );

  if (variant === 'higher-pair') {
    let first = pickOne(champions, rng);
    let second = pickOne(
      champions.filter(
        (c) =>
          c.id !== first.id &&
          getStatValue(c, stat.key) !== getStatValue(first, stat.key),
      ),
      rng,
    );

    // Difficulty-aware margin: easy prefers larger gaps, hard prefers tighter gaps.
    if (ctx.difficulty === 'easy') {
      const candidates = champions.filter(
        (c) =>
          c.id !== first.id &&
          Math.abs(getStatValue(c, stat.key) - getStatValue(first, stat.key)) >= 15,
      );
      if (candidates.length > 0) {
        second = pickOne(candidates, rng);
      }
    } else if (ctx.difficulty === 'hard') {
      const candidates = champions.filter((c) => {
        const diff = Math.abs(getStatValue(c, stat.key) - getStatValue(first, stat.key));
        return c.id !== first.id && diff > 0 && diff <= 25;
      });
      if (candidates.length > 0) {
        second = pickOne(candidates, rng);
      }
    }

    const pair = shuffleDeterministic([first, second], rng);
    const valA = getStatValue(pair[0]!, stat.key);
    const valB = getStatValue(pair[1]!, stat.key);
    const winner = valA > valB ? pair[0]! : pair[1]!;
    const loser = valA > valB ? pair[1]! : pair[0]!;

    const options: AnswerOption[] = pair.map((c) => ({
      id: c.id,
      label: c.name,
      imageUrl: c.portraitUrl,
      subtitle: `${c.tags.join(', ')}`,
    }));

    return {
      id: `stats-v1-pair-${stat.key}-${pair[0]!.id}-${pair[1]!.id}-${ctx.questionIndex}`,
      category: 'statistics',
      difficulty: ctx.difficulty,
      prompt: `Which champion has higher ${stat.label}?`,
      subtitle: `Compares ${stat.label} (no level scaling).`,
      inputMode: 'multiple-choice',
      options,
      hints: [
        {
          level: 1,
          label: 'Hint 1 · Value Range',
          content: `One champion has ${Math.min(valA, valB)} ${stat.unit}, the other is higher.`,
        },
        {
          level: 2,
          label: 'Hint 2 · Difference',
          content: `Difference between the two champions: ${Math.abs(valA - valB)} ${stat.unit}.`,
        },
        {
          level: 3,
          label: 'Hint 3 · Winner Role',
          content: `${winner.tags.join(', ')} beats ${loser.name}.`,
        },
      ],
      expectedAnswerId: winner.id,
      expectedAnswerLabel: winner.name,
      metadata: {
        generatorVersion: 'statistics-v1',
        variant,
        statKey: stat.key,
        values: {
          [pair[0]!.id]: valA,
          [pair[1]!.id]: valB,
        },
      },
    };
  }

  if (variant === 'highest-four' || variant === 'lowest-four') {
    const selected: NormalizedChampion[] = [];
    const usedValues = new Set<number>();
    for (const candidate of shuffleDeterministic(champions, rng)) {
      const val = getStatValue(candidate, stat.key);
      if (!usedValues.has(val)) {
        usedValues.add(val);
        selected.push(candidate);
      }
      if (selected.length === 4) {
        break;
      }
    }

    const sorted = [...selected].sort(
      (a, b) => getStatValue(a, stat.key) - getStatValue(b, stat.key),
    );
    const winner = variant === 'highest-four' ? sorted[3]! : sorted[0]!;
    const winnerVal = getStatValue(winner, stat.key);

    const options: AnswerOption[] = selected.map((c) => ({
      id: c.id,
      label: c.name,
      imageUrl: c.portraitUrl,
      subtitle: c.tags.join(', '),
    }));

    return {
      id: `stats-v1-${variant}-${stat.key}-${winner.id}-${ctx.questionIndex}`,
      category: 'statistics',
      difficulty: ctx.difficulty,
      prompt: `Which champion has the ${variant === 'highest-four' ? 'highest' : 'lowest'} ${stat.label}?`,
      subtitle: `All four champions have distinct ${stat.label} values.`,
      inputMode: 'multiple-choice',
      options,
      hints: [
        {
          level: 1,
          label: 'Hint 1 · Winning Value',
          content: `The target value is ${winnerVal} ${stat.unit}.`,
        },
        {
          level: 2,
          label: 'Hint 2 · Champion Class',
          content: `Target champion roles: ${winner.tags.join(', ')}`,
        },
        {
          level: 3,
          label: 'Hint 3 · First Letter',
          content: `Starts with "${winner.name.slice(0, 1)}"`,
        },
      ],
      expectedAnswerId: winner.id,
      expectedAnswerLabel: winner.name,
      metadata: {
        generatorVersion: 'statistics-v1',
        variant,
        statKey: stat.key,
      },
    };
  }

  // individual-value
  const target = pickOne(champions, rng);
  const targetVal = getStatValue(target, stat.key);
  const distinctPoolVals = Array.from(
    new Set(
      champions
        .map((c) => getStatValue(c, stat.key))
        .filter((v) => v !== targetVal),
    ),
  );
  const distractorVals = pickDistinct(distinctPoolVals, 3, rng);
  const allVals = shuffleDeterministic([targetVal, ...distractorVals], rng);

  return {
    id: `stats-v1-val-${stat.key}-${target.id}-${ctx.questionIndex}`,
    category: 'statistics',
    difficulty: ctx.difficulty,
    prompt: `What is ${target.name}'s ${stat.label}?`,
    subtitle: `${target.title} · Level 1 Base value (no runes or items).`,
    mediaUrl: target.portraitUrl,
    inputMode: 'multiple-choice',
    options: allVals.map((val) => ({
      id: String(val),
      label: `${val} ${stat.unit}`,
    })),
    hints: [
      {
        level: 1,
        label: 'Hint 1 · Parity / Bounds',
        content: `Value is between ${Math.max(0, targetVal - 20)} and ${targetVal + 20} ${stat.unit}.`,
      },
      {
        level: 2,
        label: 'Hint 2 · Champion Archetype',
        content: `${target.name} is classified as: ${target.tags.join(', ')}`,
      },
      {
        level: 3,
        label: 'Hint 3 · Exact Tens Bracket',
        content: `Closest multiple of 10: ${Math.round(targetVal / 10) * 10} ${stat.unit}`,
      },
    ],
    expectedAnswerId: String(targetVal),
    expectedAnswerLabel: `${targetVal} ${stat.unit}`,
    acceptedAliases: [String(targetVal)],
    metadata: {
      generatorVersion: 'statistics-v1',
      variant,
      statKey: stat.key,
      targetChampionId: target.id,
    },
  };
}

export const statisticsMinigame: MinigameDefinition = {
  id: 'statistics',
  name: 'Statistics',
  shortDescription: 'Compare and identify Level 1 base champion statistics.',
  availability: 'ready',
  availabilityNote: 'Uses validated Data Dragon Level 1 base stats with strict tie prevention.',
  supportsOpenAnswer: false,
  supportsMultipleChoice: true,
  dailyQuestionCount: 3,
  generateQuestion: generateStatisticsQuestion,
};
