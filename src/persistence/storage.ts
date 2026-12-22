import { GAMEPLAY_CONFIG } from '../config/gameplay';
import type { DailyChallengeRecord } from '../daily/dailyInfrastructure';
import type { DailyCategoryProgress } from '../daily/progression';
import type {
  AnswerInputMode,
  DifficultyLevel,
  FreePlayQuestionCount,
  QuizCategoryId,
  QuizSessionState,
} from '../types/quiz';

export const STORAGE_KEY = 'lolquiz:state';

export interface DailyStats {
  totalDaysCompleted: number;
  dailyStreak: number;
  bestDailyStreak: number;
  perfectStreak: number;
  bestPerfectStreak: number;
  categoryStreaks: Partial<Record<QuizCategoryId, number>>;
  completedDateKeys: string[];
  dailyProgressByDate: Record<string, Partial<Record<QuizCategoryId, DailyCategoryProgress>>>;
}

export interface FreePlayStats {
  sessionsCompleted: number;
  questionsAnswered: number;
  correctAnswers: number;
  byCategory: Partial<Record<QuizCategoryId, { answered: number; correct: number }>>;
}

export interface FreePlayPreferences {
  categories: QuizCategoryId[];
  questionCount: FreePlayQuestionCount;
  difficulty: DifficultyLevel;
  answerInputMode: AnswerInputMode;
}

export interface PersistedAppState {
  schemaVersion: number;
  updatedAt: string;
  preferences: {
    presentationMode: boolean;
    lastFreePlay: FreePlayPreferences;
  };
  dailyStats: DailyStats;
  freePlayStats: FreePlayStats;
  dailyArchive: Record<string, DailyChallengeRecord>;
  activeSession: QuizSessionState | null;
}

export function createDefaultPersistedState(): PersistedAppState {
  return {
    schemaVersion: GAMEPLAY_CONFIG.storageSchemaVersion,
    updatedAt: new Date().toISOString(),
    preferences: {
      presentationMode: GAMEPLAY_CONFIG.ui.defaultPresentationMode,
      lastFreePlay: {
        categories: [...GAMEPLAY_CONFIG.freePlay.defaultCategories],
        questionCount: GAMEPLAY_CONFIG.freePlay.defaultQuestionCount,
        difficulty: GAMEPLAY_CONFIG.freePlay.defaultDifficulty,
        answerInputMode: GAMEPLAY_CONFIG.freePlay.defaultAnswerInputMode,
      },
    },
    dailyStats: {
      totalDaysCompleted: 0,
      dailyStreak: 0,
      bestDailyStreak: 0,
      perfectStreak: 0,
      bestPerfectStreak: 0,
      categoryStreaks: {},
      completedDateKeys: [],
      dailyProgressByDate: {},
    },
    freePlayStats: {
      sessionsCompleted: 0,
      questionsAnswered: 0,
      correctAnswers: 0,
      byCategory: {},
    },
    dailyArchive: {},
    activeSession: null,
  };
}

export function migratePersistedState(raw: unknown): PersistedAppState {
  const fallback = createDefaultPersistedState();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const candidate = raw as Partial<PersistedAppState>;
  if (typeof candidate.schemaVersion !== 'number') {
    return fallback;
  }

  // Migrate v1 -> v2 and load v2 cleanly
  if (candidate.schemaVersion === 1 || candidate.schemaVersion === 2) {
    return {
      ...fallback,
      ...candidate,
      schemaVersion: GAMEPLAY_CONFIG.storageSchemaVersion,
      preferences: {
        ...fallback.preferences,
        ...candidate.preferences,
        lastFreePlay: {
          ...fallback.preferences.lastFreePlay,
          ...candidate.preferences?.lastFreePlay,
        },
      },
      dailyStats: {
        ...fallback.dailyStats,
        ...candidate.dailyStats,
        dailyProgressByDate: candidate.dailyStats?.dailyProgressByDate ?? {},
      },
      freePlayStats: {
        ...fallback.freePlayStats,
        ...candidate.freePlayStats,
      },
      dailyArchive: candidate.dailyArchive ?? {},
      activeSession: candidate.activeSession ?? null,
    };
  }

  return fallback;
}

export function loadPersistedState(storage: Storage | undefined = getSafeLocalStorage()): PersistedAppState {
  if (!storage) {
    return createDefaultPersistedState();
  }

  try {
    const rawText = storage.getItem(STORAGE_KEY);
    if (!rawText) {
      return createDefaultPersistedState();
    }
    const parsed: unknown = JSON.parse(rawText);
    return migratePersistedState(parsed);
  } catch {
    return createDefaultPersistedState();
  }
}

export function savePersistedState(
  state: PersistedAppState,
  storage: Storage | undefined = getSafeLocalStorage(),
): PersistedAppState {
  const nextState: PersistedAppState = {
    ...state,
    schemaVersion: GAMEPLAY_CONFIG.storageSchemaVersion,
    updatedAt: new Date().toISOString(),
  };

  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch {
      // Ignore quota errors cleanly without crashing gameplay.
    }
  }

  return nextState;
}

function getSafeLocalStorage(): Storage | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export interface FeedbackReport {
  reportVersion: 1;
  createdAt: string;
  appVersion: string;
  patchVersion: string;
  category: string;
  summary: string;
  details: string;
  sessionContext: {
    mode?: string;
    dailyDateKey?: string;
    questionId?: string;
    presentationMode: boolean;
  };
}

export function buildFeedbackReport(params: {
  patchVersion: string;
  category: string;
  summary: string;
  details: string;
  state: PersistedAppState;
}): FeedbackReport {
  const active = params.state.activeSession;
  const currentQ = active?.questions[active.currentIndex];

  const sessionContext: FeedbackReport['sessionContext'] = {
    presentationMode: params.state.preferences.presentationMode,
  };
  if (active?.mode !== undefined) {
    sessionContext.mode = active.mode;
  }
  if (active?.dailyDateKey !== undefined) {
    sessionContext.dailyDateKey = active.dailyDateKey;
  }
  if (currentQ?.id !== undefined) {
    sessionContext.questionId = currentQ.id;
  }

  return {
    reportVersion: 1,
    createdAt: new Date().toISOString(),
    appVersion: GAMEPLAY_CONFIG.appVersion,
    patchVersion: params.patchVersion,
    category: params.category.trim() || 'general',
    summary: params.summary.trim(),
    details: params.details.trim(),
    sessionContext,
  };
}
