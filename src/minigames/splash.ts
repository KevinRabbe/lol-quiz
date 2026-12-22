import { getChampions } from '../data/datasetLoader';
import type { NormalizedChampion, NormalizedSkin } from '../types/dataset';
import type {
  AnswerOption,
  MinigameDefinition,
  MinigameGenerationContext,
  QuizQuestion,
} from '../types/quiz';
import { makeRng, pickDistinct, pickOne, shuffleDeterministic } from './helpers';

export type SplashQuestionVariant = 'champion-from-splash' | 'skin-from-splash';

export interface EligibleSplashEntry {
  champion: NormalizedChampion;
  skin: NormalizedSkin;
  isDefaultSkin: boolean;
}

export interface SplashPoolAudit {
  totalRawSkins: number;
  eligibleEntries: EligibleSplashEntry[];
  rejectedDuplicateOrInvalid: number;
}

let cachedSplashAudit: SplashPoolAudit | null = null;

export function getSplashPoolAudit(): SplashPoolAudit {
  if (cachedSplashAudit) {
    return cachedSplashAudit;
  }

  const champions = getChampions();
  const seenUrls = new Set<string>();
  const eligibleEntries: EligibleSplashEntry[] = [];
  let totalRawSkins = 0;
  let rejectedDuplicateOrInvalid = 0;

  for (const champ of champions) {
    for (const skin of champ.skins) {
      totalRawSkins += 1;
      if (
        !skin.splashUrl.startsWith('https://') ||
        seenUrls.has(skin.splashUrl) ||
        !skin.name.trim()
      ) {
        rejectedDuplicateOrInvalid += 1;
        continue;
      }
      seenUrls.add(skin.splashUrl);
      eligibleEntries.push({
        champion: champ,
        skin,
        isDefaultSkin: skin.num === 0,
      });
    }
  }

  cachedSplashAudit = {
    totalRawSkins,
    eligibleEntries,
    rejectedDuplicateOrInvalid,
  };
  return cachedSplashAudit;
}

export function generateSplashQuestion(ctx: MinigameGenerationContext): QuizQuestion {
  const audit = getSplashPoolAudit();
  const rng = makeRng(`${ctx.seed}::splash::${ctx.questionIndex}`);

  const variant: SplashQuestionVariant =
    ctx.difficulty === 'easy'
      ? 'champion-from-splash'
      : pickOne(['champion-from-splash', 'skin-from-splash'], rng);

  let pool = audit.eligibleEntries;
  if (ctx.difficulty === 'easy') {
    pool = pool.filter((e) => e.isDefaultSkin);
  } else if (variant === 'skin-from-splash') {
    pool = pool.filter((e) => !e.isDefaultSkin);
  }

  const target = pickOne(pool, rng);
  const champions = getChampions();

  const initialScale =
    ctx.difficulty === 'easy' ? 1.6 : ctx.difficulty === 'normal' ? 2.4 : 3.2;
  const originX = 25 + Math.floor(rng() * 50);
  const originY = 20 + Math.floor(rng() * 50);

  if (variant === 'champion-from-splash') {
    const distractors = pickDistinct(
      champions.filter((c) => c.id !== target.champion.id),
      3,
      rng,
    );
    const options: AnswerOption[] = shuffleDeterministic(
      [target.champion, ...distractors],
      rng,
    ).map((c) => ({
      id: c.id,
      label: c.name,
      imageUrl: c.portraitUrl,
      subtitle: c.tags.join(', '),
    }));

    return {
      id: `splash-v1-champ-${target.champion.id}-${target.skin.num}-${ctx.questionIndex}`,
      category: 'splash',
      difficulty: ctx.difficulty,
      prompt: 'Which champion is featured in this splash artwork?',
      subtitle: 'Reveal hints to zoom out and uncover more of the artwork.',
      mediaUrl: target.skin.splashUrl,
      inputMode: ctx.inputMode,
      ...(ctx.inputMode === 'multiple-choice' ? { options } : {}),
      hints: [
        {
          level: 1,
          label: 'Hint 1 · Zoom Out & Champion Role',
          content: `Zoom expanded · Roles: ${target.champion.tags.join(', ')}`,
        },
        {
          level: 2,
          label: 'Hint 2 · Full Artwork & Title',
          content: `Full artwork revealed · Champion title: "${target.champion.title}"`,
        },
        {
          level: 3,
          label: 'Hint 3 · First Letter',
          content: `Starts with "${target.champion.name.slice(0, 1)}" (${target.champion.name.length} characters)`,
        },
      ],
      expectedAnswerId: target.champion.id,
      expectedAnswerLabel: target.champion.name,
      acceptedAliases: [target.champion.id],
      metadata: {
        generatorVersion: 'splash-v1',
        variant,
        initialScale,
        originX,
        originY,
      },
    };
  }

  // skin-from-splash
  const otherSkins = audit.eligibleEntries.filter(
    (e) => !e.isDefaultSkin && e.skin.name !== target.skin.name,
  );
  const skinDistractors = pickDistinct(otherSkins, 3, rng);
  const skinOptions: AnswerOption[] = shuffleDeterministic(
    [target, ...skinDistractors],
    rng,
  ).map((e) => ({
    id: e.skin.name,
    label: e.skin.name,
    subtitle: e.champion.name,
  }));

  return {
    id: `splash-v1-skin-${target.champion.id}-${target.skin.num}-${ctx.questionIndex}`,
    category: 'splash',
    difficulty: ctx.difficulty,
    prompt: `Identify the ${target.champion.name} skin from this splash artwork`,
    subtitle: 'Reveal hints to zoom out.',
    mediaUrl: target.skin.splashUrl,
    inputMode: 'multiple-choice',
    options: skinOptions,
    hints: [
      {
        level: 1,
        label: 'Hint 1 · Zoom Out',
        content: `Zoom expanded · Champion: ${target.champion.name}`,
      },
      {
        level: 2,
        label: 'Hint 2 · Full Artwork',
        content: 'Full splash artwork revealed.',
      },
      {
        level: 3,
        label: 'Hint 3 · Skin Name Clue',
        content: `Skin name starts with "${target.skin.name.slice(0, 1)}"`,
      },
    ],
    expectedAnswerId: target.skin.name,
    expectedAnswerLabel: target.skin.name,
    metadata: {
      generatorVersion: 'splash-v1',
      variant,
      initialScale,
      originX,
      originY,
    },
  };
}

export const splashMinigame: MinigameDefinition = {
  id: 'splash',
  name: 'Splash Art',
  shortDescription: 'Identify champions and skins from cropped official splash artwork.',
  availability: 'ready',
  availabilityNote: '9,328 validated splash artworks with difficulty-scaled cropping and progressive zoom.',
  supportsOpenAnswer: true,
  supportsMultipleChoice: true,
  dailyQuestionCount: 3,
  generateQuestion: generateSplashQuestion,
};
