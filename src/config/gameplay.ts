import type {
  AnswerInputMode,
  DifficultyLevel,
  FreePlayQuestionCount,
  QuizCategoryId,
} from '../types/quiz';

export interface GameplayConfig {
  appName: string;
  appVersion: string;
  challengeGeneratorVersion: string;
  storageSchemaVersion: number;
  daily: {
    timezone: 'Europe/Berlin';
    resetHour: 3;
    resetMinute: 0;
    classicQuestionCount: number;
    additionalCategoryQuestionCount: number;
  };
  freePlay: {
    questionCounts: readonly FreePlayQuestionCount[];
    difficulties: readonly DifficultyLevel[];
    answerInputModes: readonly AnswerInputMode[];
    defaultCategories: readonly QuizCategoryId[];
    defaultQuestionCount: FreePlayQuestionCount;
    defaultDifficulty: DifficultyLevel;
    defaultAnswerInputMode: AnswerInputMode;
  };
  hints: {
    maxHintsPerQuestion: number;
    allowUnlimitedRevealWithoutPenaltyInFreePlay: boolean;
  };
  ui: {
    maxAutocompleteSuggestions: number;
    defaultPresentationMode: boolean;
    allowCountdownTimer: false;
  };
  categoriesOrder: readonly QuizCategoryId[];
}

export const GAMEPLAY_CONFIG: GameplayConfig = {
  appName: 'LoL Quiz',
  appVersion: '0.1.0',
  challengeGeneratorVersion: '1.0.0',
  storageSchemaVersion: 1,
  daily: {
    timezone: 'Europe/Berlin',
    resetHour: 3,
    resetMinute: 0,
    classicQuestionCount: 1,
    additionalCategoryQuestionCount: 3,
  },
  freePlay: {
    questionCounts: [10, 20, 50, 'endless'],
    difficulties: ['easy', 'normal', 'hard', 'mixed'],
    answerInputModes: ['open', 'multiple-choice', 'mixed'],
    defaultCategories: ['classic', 'abilities', 'splash', 'statistics', 'items'],
    defaultQuestionCount: 10,
    defaultDifficulty: 'mixed',
    defaultAnswerInputMode: 'mixed',
  },
  hints: {
    maxHintsPerQuestion: 3,
    allowUnlimitedRevealWithoutPenaltyInFreePlay: true,
  },
  ui: {
    maxAutocompleteSuggestions: 8,
    defaultPresentationMode: false,
    allowCountdownTimer: false,
  },
  categoriesOrder: [
    'classic',
    'abilities',
    'splash',
    'voice',
    'statistics',
    'items',
    'lore',
  ],
};
