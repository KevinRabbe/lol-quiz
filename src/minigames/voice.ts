import { getChampionMetadata, getChampions } from '../data/datasetLoader';
import type {
  AnswerOption,
  MinigameDefinition,
  MinigameGenerationContext,
  QuizQuestion,
} from '../types/quiz';
import { makeRng, pickDistinct, pickOne, shuffleDeterministic } from './helpers';

export type VoiceClipType = 'choose' | 'ban';

export function buildCommunityDragonVoUrl(championKey: string, clipType: VoiceClipType): string {
  const folder = clipType === 'choose' ? 'champion-choose-vo' : 'champion-ban-vo';
  return `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/${folder}/${championKey}.ogg`;
}

export function generateVoiceQuestion(ctx: MinigameGenerationContext): QuizQuestion {
  const champions = getChampions();
  const rng = makeRng(`${ctx.seed}::voice::${ctx.questionIndex}`);
  const target = pickOne(champions, rng);
  const meta = getChampionMetadata(target.id);

  const clipType: VoiceClipType =
    ctx.difficulty === 'hard'
      ? 'ban'
      : ctx.difficulty === 'normal'
        ? pickOne(['choose', 'ban'], rng)
        : 'choose';

  const audioUrl = buildCommunityDragonVoUrl(target.key, clipType);

  const distractors = pickDistinct(
    champions.filter((c) => c.id !== target.id),
    3,
    rng,
  );
  const options: AnswerOption[] = shuffleDeterministic([target, ...distractors], rng).map(
    (c) => ({
      id: c.id,
      label: c.name,
      imageUrl: c.portraitUrl,
      subtitle: c.tags.join(', '),
    }),
  );

  return {
    id: `voice-v1-${clipType}-${target.id}-${ctx.questionIndex}`,
    category: 'voice',
    difficulty: ctx.difficulty,
    prompt: 'Which champion speaks this voice line?',
    subtitle:
      clipType === 'choose'
        ? 'Champion Select (Pick) voice recording · Source: CommunityDragon'
        : 'Champion Select (Ban) voice recording · Source: CommunityDragon',
    mediaUrl: audioUrl,
    inputMode: ctx.inputMode,
    ...(ctx.inputMode === 'multiple-choice' ? { options } : {}),
    hints: [
      {
        level: 1,
        label: 'Hint 1 · Region & Role',
        content: `Region: ${meta?.region ?? 'Runeterra'} · Roles: ${target.tags.join(', ')}`,
      },
      {
        level: 2,
        label: 'Hint 2 · Champion Title',
        content: `Title: "${target.title}"`,
      },
      {
        level: 3,
        label: 'Hint 3 · First Letter & Length',
        content: `Starts with "${target.name.slice(0, 1)}" (${target.name.length} characters)`,
      },
    ],
    expectedAnswerId: target.id,
    expectedAnswerLabel: target.name,
    acceptedAliases: [target.id],
    metadata: {
      generatorVersion: 'voice-v1',
      clipType,
      championKey: target.key,
      sourceAttribution: 'CommunityDragon (raw.communitydragon.org)',
    },
  };
}

export const voiceMinigame: MinigameDefinition = {
  id: 'voice',
  name: 'Voice Lines',
  shortDescription: 'Identify champions from original in-game voice recordings.',
  availability: 'ready',
  availabilityNote: '173 champions with verified CommunityDragon Champion Select & Ban VO recordings.',
  supportsOpenAnswer: true,
  supportsMultipleChoice: true,
  dailyQuestionCount: 3,
  generateQuestion: generateVoiceQuestion,
};
