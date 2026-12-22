import { normalizeLookupText } from '../data/datasetLoader';
import type {
  AnswerEvaluation,
  AnsweredQuestionRecord,
  AnswerInputMode,
  DifficultyLevel,
  FreePlayQuestionCount,
  GameMode,
  QuizCategoryId,
  QuizQuestion,
  QuizSessionState,
} from '../types/quiz';
import { defaultMinigameRegistry, type MinigameRegistry } from './minigameRegistry';

export interface CreateSessionInput {
  sessionId: string;
  mode: GameMode;
  dailyDateKey?: string;
  challengeVersion?: string;
  categories: QuizCategoryId[];
  difficulty: DifficultyLevel;
  answerInputMode: AnswerInputMode;
  targetQuestionCount: FreePlayQuestionCount | number;
  questions: QuizQuestion[];
  startedAt?: string;
}

export function createQuizSession(input: CreateSessionInput): QuizSessionState {
  const session: QuizSessionState = {
    sessionId: input.sessionId,
    mode: input.mode,
    categories: [...input.categories],
    difficulty: input.difficulty,
    answerInputMode: input.answerInputMode,
    targetQuestionCount: input.targetQuestionCount,
    questions: [...input.questions],
    currentIndex: 0,
    revealedHintsByQuestion: {},
    answers: [],
    startedAt: input.startedAt ?? new Date().toISOString(),
  };

  if (input.dailyDateKey !== undefined) {
    session.dailyDateKey = input.dailyDateKey;
  }
  if (input.challengeVersion !== undefined) {
    session.challengeVersion = input.challengeVersion;
  }

  return session;
}

export function getCurrentQuestion(session: QuizSessionState): QuizQuestion | undefined {
  return session.questions[session.currentIndex];
}

export function getRevealedHintCount(session: QuizSessionState, questionId: string): number {
  return session.revealedHintsByQuestion[questionId] ?? 0;
}

export function revealNextHint(session: QuizSessionState): QuizSessionState {
  const current = getCurrentQuestion(session);
  if (!current) {
    return session;
  }

  const currentCount = getRevealedHintCount(session, current.id);
  if (currentCount >= current.hints.length) {
    return session;
  }

  return {
    ...session,
    revealedHintsByQuestion: {
      ...session.revealedHintsByQuestion,
      [current.id]: currentCount + 1,
    },
  };
}

export function defaultEvaluateAnswer(
  question: QuizQuestion,
  submission: string,
): AnswerEvaluation {
  const normalizedSubmitted = normalizeLookupText(submission);
  const validTargets = [
    question.expectedAnswerId,
    question.expectedAnswerLabel,
    ...(question.acceptedAliases ?? []),
  ].map(normalizeLookupText);

  const isCorrect = normalizedSubmitted.length > 0 && validTargets.includes(normalizedSubmitted);

  return {
    isCorrect,
    submittedValue: submission.trim(),
    normalizedSubmitted,
    expectedAnswerId: question.expectedAnswerId,
    expectedAnswerLabel: question.expectedAnswerLabel,
    feedbackTitle: isCorrect ? 'Correct Answer' : 'Incorrect Answer',
    feedbackDetail: isCorrect
      ? `Confirmed: ${question.expectedAnswerLabel}`
      : `Expected: ${question.expectedAnswerLabel}`,
  };
}

export function submitQuestionAnswer(
  session: QuizSessionState,
  submission: string,
  registry: MinigameRegistry = defaultMinigameRegistry,
  answeredAt = new Date().toISOString(),
): { session: QuizSessionState; evaluation: AnswerEvaluation } {
  const current = getCurrentQuestion(session);
  if (!current) {
    throw new Error('Cannot submit answer: no active question in session.');
  }

  const minigame = registry.get(current.category);
  const evaluation = minigame?.evaluateAnswer
    ? minigame.evaluateAnswer(current, submission)
    : defaultEvaluateAnswer(current, submission);

  const record: AnsweredQuestionRecord = {
    questionId: current.id,
    category: current.category,
    submittedValue: submission.trim(),
    isCorrect: evaluation.isCorrect,
    hintsRevealed: getRevealedHintCount(session, current.id),
    answeredAt,
  };

  const nextAnswers = [...session.answers.filter((a) => a.questionId !== current.id), record];

  return {
    session: {
      ...session,
      answers: nextAnswers,
    },
    evaluation,
  };
}

export function advanceSession(
  session: QuizSessionState,
  completedAt = new Date().toISOString(),
): QuizSessionState {
  const nextIndex = session.currentIndex + 1;
  if (nextIndex >= session.questions.length) {
    return {
      ...session,
      currentIndex: session.questions.length,
      completedAt,
    };
  }

  return {
    ...session,
    currentIndex: nextIndex,
  };
}

export interface SessionSummary {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  accuracyPercent: number;
  totalHintsRevealed: number;
  isComplete: boolean;
}

export function getSessionSummary(session: QuizSessionState): SessionSummary {
  const totalQuestions = session.questions.length;
  const answeredCount = session.answers.length;
  const correctCount = session.answers.filter((a) => a.isCorrect).length;
  const totalHintsRevealed = session.answers.reduce((sum, a) => sum + a.hintsRevealed, 0);
  const accuracyPercent =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  return {
    totalQuestions,
    answeredCount,
    correctCount,
    accuracyPercent,
    totalHintsRevealed,
    isComplete: Boolean(session.completedAt) || session.currentIndex >= totalQuestions,
  };
}
