import { describe, expect, it } from 'vitest';
import { defaultMinigameRegistry } from '../src/engine/minigameRegistry';
import {
  advanceSession,
  createQuizSession,
  getCurrentQuestion,
  getRevealedHintCount,
  getSessionSummary,
  revealNextHint,
  submitQuestionAnswer,
} from '../src/engine/quizEngine';
import type { QuizQuestion } from '../src/types/quiz';

const SAMPLE_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    category: 'classic',
    difficulty: 'normal',
    prompt: 'Which champion is the Nine-Tailed Fox?',
    inputMode: 'open',
    hints: [
      { level: 1, label: 'Hint 1', content: 'Mage, Assassin' },
      { level: 2, label: 'Hint 2', content: 'Starts with A' },
    ],
    expectedAnswerId: 'Ahri',
    expectedAnswerLabel: 'Ahri',
  },
  {
    id: 'q2',
    category: 'classic',
    difficulty: 'normal',
    prompt: 'Which champion is Daughter of the Void?',
    inputMode: 'open',
    hints: [{ level: 1, label: 'Hint 1', content: 'Marksman' }],
    expectedAnswerId: 'Kaisa',
    expectedAnswerLabel: "Kai'Sa",
    acceptedAliases: ['Kaisa'],
  },
];

describe('Minigame Registry & Shared Quiz Engine', () => {
  it('registers all 7 approved categories and marks all 7 ready in M03', () => {
    const all = defaultMinigameRegistry.listAll();
    expect(all).toHaveLength(7);
    expect(defaultMinigameRegistry.listPlayable()).toHaveLength(7);
    expect(defaultMinigameRegistry.get('voice')?.availability).toBe('ready');
    expect(defaultMinigameRegistry.get('lore')?.availability).toBe('ready');
    expect(defaultMinigameRegistry.get('classic')?.dailyQuestionCount).toBe(1);
    expect(defaultMinigameRegistry.get('abilities')?.dailyQuestionCount).toBe(3);
  });

  it('tracks hints, punctuation-insensitive answers, progression, and summary', () => {
    let session = createQuizSession({
      sessionId: 'test-session',
      mode: 'freeplay',
      categories: ['classic'],
      difficulty: 'normal',
      answerInputMode: 'open',
      targetQuestionCount: 2,
      questions: SAMPLE_QUESTIONS,
    });

    expect(getCurrentQuestion(session)?.id).toBe('q1');
    expect(getRevealedHintCount(session, 'q1')).toBe(0);

    session = revealNextHint(session);
    expect(getRevealedHintCount(session, 'q1')).toBe(1);

    const step1 = submitQuestionAnswer(session, 'ahri');
    expect(step1.evaluation.isCorrect).toBe(true);
    session = advanceSession(step1.session);

    expect(getCurrentQuestion(session)?.id).toBe('q2');
    const step2 = submitQuestionAnswer(session, 'kaisa');
    expect(step2.evaluation.isCorrect).toBe(true);
    session = advanceSession(step2.session);

    const summary = getSessionSummary(session);
    expect(summary.isComplete).toBe(true);
    expect(summary.correctCount).toBe(2);
    expect(summary.accuracyPercent).toBe(100);
    expect(summary.totalHintsRevealed).toBe(1);
  });
});
