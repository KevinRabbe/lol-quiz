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
import { makeRng, pickOne } from '../minigames/helpers';

export interface GenerateBatchResult {
  questions: QuizQuestion[];
  exhausted: boolean;
  rejectedDuplicates: number;
}

export function generateQuestionBatch(params: {
  categories: readonly QuizCategoryId[];
  count: number;
  seed: string;
  difficulty: DifficultyLevel;
  inputMode: AnswerInputMode;
  registry?: MinigameRegistry;
}): GenerateBatchResult {
  const registry = params.registry ?? defaultMinigameRegistry;
  const rng = makeRng(`${params.seed}::batch`);
  const playable = params.categories
    .map((id) => registry.get(id))
    .filter((def): def is NonNullable<typeof def> => Boolean(def && def.generateQuestion));

  if (playable.length === 0) {
    return { questions: [], exhausted: true, rejectedDuplicates: 0 };
  }

  const questions: QuizQuestion[] = [];
  const seenKeys = new Set<string>();
  let attempts = 0;
  let rejectedDuplicates = 0;
  const maxAttempts = params.count * 6 + 20;

  while (questions.length < params.count && attempts < maxAttempts) {
    const def = playable[attempts % playable.length]!;
    const resolvedDiff: Exclude<DifficultyLevel, 'mixed'> =
      params.difficulty === 'mixed'
        ? pickOne(['easy', 'normal', 'hard'] as const, rng)
        : params.difficulty;

    const desiredMode: Exclude<AnswerInputMode, 'mixed'> =
      params.inputMode === 'mixed'
        ? pickOne(['open', 'multiple-choice'] as const, rng)
        : params.inputMode;

    const effectiveMode: Exclude<AnswerInputMode, 'mixed'> =
      desiredMode === 'open' && !def.supportsOpenAnswer
        ? 'multiple-choice'
        : desiredMode === 'multiple-choice' && !def.supportsMultipleChoice
          ? 'open'
          : desiredMode;

    const q = def.generateQuestion!({
      seed: params.seed,
      difficulty: resolvedDiff,
      inputMode: effectiveMode,
      questionIndex: attempts,
    });

    const dedupeKey = `${q.category}::${q.expectedAnswerId}::${q.prompt}`;
    attempts += 1;

    if (seenKeys.has(dedupeKey)) {
      rejectedDuplicates += 1;
      continue;
    }

    seenKeys.add(dedupeKey);
    questions.push(q);
  }

  return {
    questions,
    exhausted: questions.length < params.count,
    rejectedDuplicates,
  };
}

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
