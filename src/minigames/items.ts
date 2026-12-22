import { getEligibleItems, getItemById } from '../data/datasetLoader';
import type { NormalizedItem } from '../types/dataset';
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

export type ItemQuestionVariant =
  | 'item-from-icon'
  | 'item-from-description'
  | 'item-from-recipe'
  | 'item-price'
  | 'item-compare-price';

export interface ItemPoolAudit {
  eligibleCount: number;
  recipeEligibleCount: number;
  descriptionEligibleCount: number;
  rejectedDuplicateRecipes: number;
}

let cachedItemAudit: {
  audit: ItemPoolAudit;
  recipeItems: NormalizedItem[];
  descriptionItems: NormalizedItem[];
} | null = null;

export function getItemPoolAudit(): {
  audit: ItemPoolAudit;
  recipeItems: NormalizedItem[];
  descriptionItems: NormalizedItem[];
} {
  if (cachedItemAudit) {
    return cachedItemAudit;
  }

  const eligible = getEligibleItems();
  const recipeSignatures = new Map<string, number>();

  for (const item of eligible) {
    if (item.from.length >= 2) {
      const sig = [...item.from].sort().join('+');
      recipeSignatures.set(sig, (recipeSignatures.get(sig) ?? 0) + 1);
    }
  }

  let rejectedDuplicateRecipes = 0;
  const recipeItems = eligible.filter((item) => {
    if (item.from.length < 2) {
      return false;
    }
    const sig = [...item.from].sort().join('+');
    const isUnique = recipeSignatures.get(sig) === 1;
    if (!isUnique) {
      rejectedDuplicateRecipes += 1;
      return false;
    }
    return item.from.every((compId) => Boolean(getItemById(compId)));
  });

  const descriptionItems = eligible.filter((item) => {
    const text = item.plaintext || item.description;
    if (!text || hasUnresolvedVariables(text)) {
      return false;
    }
    const stripped = stripAnswerSpoilers(text, [item.name]);
    return stripped.replace(/\[REDACTED\]/g, '').trim().length >= 16;
  });

  cachedItemAudit = {
    audit: {
      eligibleCount: eligible.length,
      recipeEligibleCount: recipeItems.length,
      descriptionEligibleCount: descriptionItems.length,
      rejectedDuplicateRecipes,
    },
    recipeItems,
    descriptionItems,
  };
  return cachedItemAudit;
}

export function generateItemQuestion(ctx: MinigameGenerationContext): QuizQuestion {
  const eligible = getEligibleItems();
  const { recipeItems, descriptionItems } = getItemPoolAudit();
  const rng = makeRng(`${ctx.seed}::items::${ctx.questionIndex}`);

  const variants: ItemQuestionVariant[] =
    ctx.difficulty === 'easy'
      ? ['item-from-icon', 'item-price', 'item-compare-price']
      : [
          'item-from-icon',
          'item-from-description',
          'item-from-recipe',
          'item-price',
          'item-compare-price',
        ];

  const variant = pickOne(variants, rng);

  const buildItemOptions = (target: NormalizedItem): AnswerOption[] => {
    const distractors = pickDistinct(
      eligible.filter((i) => i.id !== target.id),
      3,
      rng,
    );
    return shuffleDeterministic([target, ...distractors], rng).map((i) => ({
      id: i.id,
      label: i.name,
      imageUrl: i.imageUrl,
      subtitle: `${i.gold.total}g`,
    }));
  };

  if (variant === 'item-from-icon') {
    const target = pickOne(eligible, rng);
    return {
      id: `items-v1-icon-${target.id}-${ctx.questionIndex}`,
      category: 'items',
      difficulty: ctx.difficulty,
      prompt: 'Which Summoner\'s Rift item is this?',
      mediaUrl: target.imageUrl,
      inputMode: ctx.inputMode,
      ...(ctx.inputMode === 'multiple-choice' ? { options: buildItemOptions(target) } : {}),
      hints: [
        {
          level: 1,
          label: 'Hint 1 · Total Gold Cost',
          content: `Total cost: ${target.gold.total} gold`,
        },
        {
          level: 2,
          label: 'Hint 2 · Item Tags',
          content: target.tags.length > 0 ? `Tags: ${target.tags.join(', ')}` : 'Consumable / Utility',
        },
        {
          level: 3,
          label: 'Hint 3 · First Letter',
          content: `Starts with "${target.name.slice(0, 1)}"`,
        },
      ],
      expectedAnswerId: target.id,
      expectedAnswerLabel: target.name,
      acceptedAliases: [target.name],
      metadata: {
        generatorVersion: 'items-v1',
        variant,
      },
    };
  }

  if (variant === 'item-from-description') {
    const target = pickOne(descriptionItems, rng);
    const desc = stripAnswerSpoilers(
      (target.plaintext || target.description).slice(0, 220),
      [target.name],
    );
    return {
      id: `items-v1-desc-${target.id}-${ctx.questionIndex}`,
      category: 'items',
      difficulty: ctx.difficulty,
      prompt: 'Which Summoner\'s Rift item matches this description?',
      subtitle: desc,
      inputMode: ctx.inputMode,
      ...(ctx.inputMode === 'multiple-choice' ? { options: buildItemOptions(target) } : {}),
      hints: [
        {
          level: 1,
          label: 'Hint 1 · Total Gold Cost',
          content: `Total cost: ${target.gold.total} gold`,
        },
        {
          level: 2,
          label: 'Hint 2 · Components',
          content: `Built from ${target.from.length} component(s)`,
        },
        {
          level: 3,
          label: 'Hint 3 · First Letter',
          content: `Starts with "${target.name.slice(0, 1)}"`,
        },
      ],
      expectedAnswerId: target.id,
      expectedAnswerLabel: target.name,
      acceptedAliases: [target.name],
      metadata: {
        generatorVersion: 'items-v1',
        variant,
      },
    };
  }

  if (variant === 'item-from-recipe') {
    const target = pickOne(recipeItems, rng);
    const componentNames = target.from
      .map((id) => getItemById(id)?.name ?? id)
      .join(' + ');

    return {
      id: `items-v1-recipe-${target.id}-${ctx.questionIndex}`,
      category: 'items',
      difficulty: ctx.difficulty,
      prompt: 'Which item builds from this recipe?',
      subtitle: `${componentNames} (+ ${target.gold.base}g combine cost)`,
      inputMode: ctx.inputMode,
      ...(ctx.inputMode === 'multiple-choice' ? { options: buildItemOptions(target) } : {}),
      hints: [
        {
          level: 1,
          label: 'Hint 1 · Total Gold Cost',
          content: `Total cost: ${target.gold.total} gold`,
        },
        {
          level: 2,
          label: 'Hint 2 · Item Tags',
          content: target.tags.length > 0 ? `Tags: ${target.tags.join(', ')}` : 'Completed item',
        },
        {
          level: 3,
          label: 'Hint 3 · First Letter',
          content: `Starts with "${target.name.slice(0, 1)}"`,
        },
      ],
      expectedAnswerId: target.id,
      expectedAnswerLabel: target.name,
      acceptedAliases: [target.name],
      metadata: {
        generatorVersion: 'items-v1',
        variant,
      },
    };
  }

  if (variant === 'item-price') {
    const target = pickOne(eligible, rng);
    const distinctPrices = Array.from(
      new Set(eligible.map((i) => i.gold.total).filter((g) => g !== target.gold.total)),
    );
    const distractors = pickDistinct(distinctPrices, 3, rng);
    const priceOptions = shuffleDeterministic([target.gold.total, ...distractors], rng).map(
      (price) => ({
        id: String(price),
        label: `${price} Gold`,
      }),
    );

    return {
      id: `items-v1-price-${target.id}-${ctx.questionIndex}`,
      category: 'items',
      difficulty: ctx.difficulty,
      prompt: `What is the total gold cost of ${target.name}?`,
      subtitle: `Sell value: ${target.gold.sell}g`,
      mediaUrl: target.imageUrl,
      inputMode: 'multiple-choice',
      options: priceOptions,
      hints: [
        {
          level: 1,
          label: 'Hint 1 · Combine Cost',
          content: `Base combine cost is ${target.gold.base}g`,
        },
        {
          level: 2,
          label: 'Hint 2 · Components',
          content: `Built from ${target.from.length} component(s)`,
        },
        {
          level: 3,
          label: 'Hint 3 · Gold Bracket',
          content: `Between ${Math.max(0, target.gold.total - 300)}g and ${target.gold.total + 300}g`,
        },
      ],
      expectedAnswerId: String(target.gold.total),
      expectedAnswerLabel: `${target.gold.total} Gold`,
      acceptedAliases: [String(target.gold.total)],
      metadata: {
        generatorVersion: 'items-v1',
        variant,
      },
    };
  }

  // item-compare-price
  const first = pickOne(eligible, rng);
  const second = pickOne(
    eligible.filter((i) => i.id !== first.id && i.gold.total !== first.gold.total),
    rng,
  );
  const pair = shuffleDeterministic([first, second], rng);
  const winner = pair[0]!.gold.total > pair[1]!.gold.total ? pair[0]! : pair[1]!;

  return {
    id: `items-v1-cmp-${pair[0]!.id}-${pair[1]!.id}-${ctx.questionIndex}`,
    category: 'items',
    difficulty: ctx.difficulty,
    prompt: 'Which Summoner\'s Rift item has the higher total gold cost?',
    inputMode: 'multiple-choice',
    options: pair.map((i) => ({
      id: i.id,
      label: i.name,
      imageUrl: i.imageUrl,
      subtitle: i.tags.slice(0, 2).join(', ') || 'Item',
    })),
    hints: [
      {
        level: 1,
        label: 'Hint 1 · Cost Difference',
        content: `Price difference: ${Math.abs(pair[0]!.gold.total - pair[1]!.gold.total)} gold`,
      },
      {
        level: 2,
        label: 'Hint 2 · Lower Cost',
        content: `The cheaper item costs ${Math.min(pair[0]!.gold.total, pair[1]!.gold.total)} gold.`,
      },
      {
        level: 3,
        label: 'Hint 3 · Winner First Letter',
        content: `Starts with "${winner.name.slice(0, 1)}"`,
      },
    ],
    expectedAnswerId: winner.id,
    expectedAnswerLabel: winner.name,
    metadata: {
      generatorVersion: 'items-v1',
      variant,
    },
  };
}

export const itemsMinigame: MinigameDefinition = {
  id: 'items',
  name: 'Items',
  shortDescription: 'Identify items from icons, descriptions, recipes, and gold prices.',
  availability: 'ready',
  availabilityNote: 'Uses validated Summoner\'s Rift eligible item pool (excludes internal & mode variants).',
  supportsOpenAnswer: true,
  supportsMultipleChoice: true,
  dailyQuestionCount: 3,
  generateQuestion: generateItemQuestion,
};
