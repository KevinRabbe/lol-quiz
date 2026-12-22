import type { DailyStats, PersistedAppState } from '../persistence/storage';
import type { QuizCategoryId, QuizSessionState } from '../types/quiz';

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const utc = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr) + deltaDays, 12, 0, 0));
  const y = String(utc.getUTCFullYear()).padStart(4, '0');
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface DailyCategoryProgress {
  completed: boolean;
  correct: number;
  total: number;
}

/**
 * Updates Daily progression & streaks after completing a Daily category or full Daily session.
 * Historical archive replays (`sessionDailyDateKey !== activeDailyDateKey`) do NOT grant
 * current-day streak credit.
 */
export function applyDailySessionResult(params: {
  stats: DailyStats;
  session: QuizSessionState;
  activeDailyDateKey: string;
  requiredCategories: readonly QuizCategoryId[];
}): DailyStats {
  const { stats, session, activeDailyDateKey, requiredCategories } = params;
  const sessionDate = session.dailyDateKey;
  if (!sessionDate) {
    return stats;
  }

  const isCurrentDay = sessionDate === activeDailyDateKey;
  const existingDayProgress = stats.dailyProgressByDate[sessionDate] ?? {};
  const nextDayProgress: Partial<Record<QuizCategoryId, DailyCategoryProgress>> = {
    ...existingDayProgress,
  };

  const categoryBuckets = new Map<QuizCategoryId, { correct: number; total: number }>();
  for (const q of session.questions) {
    const bucket = categoryBuckets.get(q.category) ?? { correct: 0, total: 0 };
    bucket.total += 1;
    const ans = session.answers.find((a) => a.questionId === q.id);
    if (ans?.isCorrect) {
      bucket.correct += 1;
    }
    categoryBuckets.set(q.category, bucket);
  }

  const nextCategoryStreaks = { ...stats.categoryStreaks };

  for (const [cat, counts] of categoryBuckets.entries()) {
    const prevCat = nextDayProgress[cat];
    nextDayProgress[cat] = {
      completed: true,
      correct: Math.max(prevCat?.correct ?? 0, counts.correct),
      total: counts.total,
    };

    if (isCurrentDay && !prevCat?.completed && counts.correct === counts.total) {
      nextCategoryStreaks[cat] = (nextCategoryStreaks[cat] ?? 0) + 1;
    } else if (isCurrentDay && !prevCat?.completed && counts.correct < counts.total) {
      nextCategoryStreaks[cat] = 0;
    }
  }

  const nextProgressByDate = {
    ...stats.dailyProgressByDate,
    [sessionDate]: nextDayProgress,
  };

  if (!isCurrentDay) {
    // Historical archive play: record progress for archive view, never grant current-day streak credit.
    return {
      ...stats,
      dailyProgressByDate: nextProgressByDate,
    };
  }

  const allRequiredCompleted = requiredCategories.every(
    (cat) => nextDayProgress[cat]?.completed === true,
  );
  const allPerfect =
    allRequiredCompleted &&
    requiredCategories.every((cat) => {
      const p = nextDayProgress[cat];
      return p && p.correct === p.total;
    });

  const alreadyCountedToday = stats.completedDateKeys.includes(sessionDate);
  let nextDailyStreak = stats.dailyStreak;
  let nextBestDaily = stats.bestDailyStreak;
  let nextPerfectStreak = stats.perfectStreak;
  let nextBestPerfect = stats.bestPerfectStreak;
  let nextTotalDays = stats.totalDaysCompleted;
  const nextCompletedDates = [...stats.completedDateKeys];

  if (allRequiredCompleted && !alreadyCountedToday) {
    const yesterdayKey = shiftDateKey(sessionDate, -1);
    const lastCompleted = nextCompletedDates[nextCompletedDates.length - 1];
    nextDailyStreak = lastCompleted === yesterdayKey ? stats.dailyStreak + 1 : 1;
    nextBestDaily = Math.max(stats.bestDailyStreak, nextDailyStreak);
    nextTotalDays += 1;
    nextCompletedDates.push(sessionDate);

    if (allPerfect) {
      nextPerfectStreak = lastCompleted === yesterdayKey ? stats.perfectStreak + 1 : 1;
      nextBestPerfect = Math.max(stats.bestPerfectStreak, nextPerfectStreak);
    } else {
      nextPerfectStreak = 0;
    }
  }

  return {
    ...stats,
    totalDaysCompleted: nextTotalDays,
    dailyStreak: nextDailyStreak,
    bestDailyStreak: nextBestDaily,
    perfectStreak: nextPerfectStreak,
    bestPerfectStreak: nextBestPerfect,
    categoryStreaks: nextCategoryStreaks,
    completedDateKeys: nextCompletedDates,
    dailyProgressByDate: nextProgressByDate,
  };
}

export function applyFreePlaySessionResult(
  state: PersistedAppState,
  session: QuizSessionState,
): PersistedAppState {
  if (session.mode !== 'freeplay') {
    return state;
  }

  const nextByCategory = { ...state.freePlayStats.byCategory };
  let addedAnswered = 0;
  let addedCorrect = 0;

  for (const ans of session.answers) {
    addedAnswered += 1;
    if (ans.isCorrect) {
      addedCorrect += 1;
    }
    const prevCat = nextByCategory[ans.category] ?? { answered: 0, correct: 0 };
    nextByCategory[ans.category] = {
      answered: prevCat.answered + 1,
      correct: prevCat.correct + (ans.isCorrect ? 1 : 0),
    };
  }

  return {
    ...state,
    freePlayStats: {
      sessionsCompleted: state.freePlayStats.sessionsCompleted + 1,
      questionsAnswered: state.freePlayStats.questionsAnswered + addedAnswered,
      correctAnswers: state.freePlayStats.correctAnswers + addedCorrect,
      byCategory: nextByCategory,
    },
  };
}
