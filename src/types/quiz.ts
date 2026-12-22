export type QuizCategoryId =
  | 'classic'
  | 'abilities'
  | 'splash'
  | 'voice'
  | 'statistics'
  | 'items'
  | 'lore';

export type GameMode = 'daily' | 'freeplay';

export type DifficultyLevel = 'easy' | 'normal' | 'hard' | 'mixed';

export type AnswerInputMode = 'open' | 'multiple-choice' | 'mixed';

export type FreePlayQuestionCount = 10 | 20 | 50 | 'endless';

export type CategoryAvailability = 'ready' | 'foundation' | 'blocked-dependency';

export interface HintItem {
  level: number;
  label: string;
  content: string;
}

export interface AnswerOption {
  id: string;
  label: string;
  imageUrl?: string;
  subtitle?: string;
}

export interface QuizQuestion {
  id: string;
  category: QuizCategoryId;
  difficulty: Exclude<DifficultyLevel, 'mixed'>;
  prompt: string;
  subtitle?: string;
  mediaUrl?: string;
  inputMode: Exclude<AnswerInputMode, 'mixed'>;
  options?: AnswerOption[];
  hints: HintItem[];
  expectedAnswerId: string;
  expectedAnswerLabel: string;
  acceptedAliases?: string[];
  metadata?: Record<string, unknown>;
}

export interface AnswerEvaluation {
  isCorrect: boolean;
  submittedValue: string;
  normalizedSubmitted: string;
  expectedAnswerId: string;
  expectedAnswerLabel: string;
  feedbackTitle: string;
  feedbackDetail: string;
}

export interface AnsweredQuestionRecord {
  questionId: string;
  category: QuizCategoryId;
  submittedValue: string;
  isCorrect: boolean;
  hintsRevealed: number;
  answeredAt: string;
}

export interface QuizSessionState {
  sessionId: string;
  mode: GameMode;
  dailyDateKey?: string;
  challengeVersion?: string;
  categories: QuizCategoryId[];
  difficulty: DifficultyLevel;
  answerInputMode: AnswerInputMode;
  targetQuestionCount: FreePlayQuestionCount | number;
  questions: QuizQuestion[];
  currentIndex: number;
  revealedHintsByQuestion: Record<string, number>;
  classicGuessesByQuestion?: Record<string, string[]>;
  surrenderedByQuestion?: Record<string, boolean>;
  answers: AnsweredQuestionRecord[];
  startedAt: string;
  completedAt?: string;
}

export interface MinigameGenerationContext {
  seed: string;
  difficulty: Exclude<DifficultyLevel, 'mixed'>;
  inputMode: Exclude<AnswerInputMode, 'mixed'>;
  questionIndex: number;
}

export interface MinigameDefinition {
  id: QuizCategoryId;
  name: string;
  shortDescription: string;
  availability: CategoryAvailability;
  availabilityNote: string;
  supportsOpenAnswer: boolean;
  supportsMultipleChoice: boolean;
  dailyQuestionCount: number;
  generateQuestion?: (ctx: MinigameGenerationContext) => QuizQuestion;
  evaluateAnswer?: (question: QuizQuestion, submission: string) => AnswerEvaluation;
}
