import { useState } from 'react';
import { Home, RotateCcw, Trophy } from 'lucide-react';
import {
  advanceSession,
  getCurrentQuestion,
  getRevealedHintCount,
  getSessionSummary,
  revealNextHint,
  submitQuestionAnswer,
} from '../engine/quizEngine';
import type { AnswerEvaluation, QuizSessionState } from '../types/quiz';
import { ClassicBoard } from './minigames/ClassicBoard';
import { StandardQuestionView } from './minigames/StandardQuestionView';

export interface QuizPlayerProps {
  session: QuizSessionState;
  onSessionChange: (session: QuizSessionState) => void;
  onReplay: () => void;
  onExitHome: () => void;
}

export function QuizPlayer({
  session,
  onSessionChange,
  onReplay,
  onExitHome,
}: QuizPlayerProps) {
  const [lastEvaluation, setLastEvaluation] = useState<AnswerEvaluation | null>(null);

  const summary = getSessionSummary(session);
  const currentQuestion = getCurrentQuestion(session);

  if (summary.isComplete || !currentQuestion) {
    return (
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Trophy size={22} color="var(--accent-cyan-bright)" />
            <div>
              <h2 className="card-title">Session Complete</h2>
              <p className="card-subtitle">
                Mode: {session.mode === 'daily' ? 'Daily Challenge' : 'Practice / Free Play'}
              </p>
            </div>
          </div>
          <span className="badge badge-success">
            {summary.correctCount}/{summary.totalQuestions} Correct ({summary.accuracyPercent}%)
          </span>
        </div>

        <div className="stat-strip">
          <div className="stat-box">
            <div className="stat-label">Questions</div>
            <div className="stat-value">{summary.totalQuestions}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Correct</div>
            <div className="stat-value">{summary.correctCount}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Accuracy</div>
            <div className="stat-value">{summary.accuracyPercent}%</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Hints Used</div>
            <div className="stat-value">{summary.totalHintsRevealed}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={onReplay}>
            <RotateCcw size={15} />
            Play Again
          </button>
          <button type="button" className="btn" onClick={onExitHome}>
            <Home size={15} />
            Return Home
          </button>
        </div>
      </div>
    );
  }

  const revealedHints = getRevealedHintCount(session, currentQuestion.id);
  const answeredRecord = session.answers.find((a) => a.questionId === currentQuestion.id);
  const isLastQuestion = session.currentIndex + 1 >= session.questions.length;

  const handleAdvance = () => {
    setLastEvaluation(null);
    onSessionChange(advanceSession(session));
  };

  const handleRevealHint = () => {
    onSessionChange(revealNextHint(session));
  };

  const handleClassicGuess = (championId: string) => {
    const prevGuesses = session.classicGuessesByQuestion?.[currentQuestion.id] ?? [];
    if (prevGuesses.includes(championId)) {
      return;
    }
    const nextGuesses = [...prevGuesses, championId];
    let updated: QuizSessionState = {
      ...session,
      classicGuessesByQuestion: {
        ...session.classicGuessesByQuestion,
        [currentQuestion.id]: nextGuesses,
      },
    };

    if (championId === currentQuestion.expectedAnswerId) {
      const { session: withAnswer } = submitQuestionAnswer(updated, championId);
      updated = withAnswer;
    }

    onSessionChange(updated);
  };

  const handleClassicSurrender = () => {
    const updated: QuizSessionState = {
      ...session,
      surrenderedByQuestion: {
        ...session.surrenderedByQuestion,
        [currentQuestion.id]: true,
      },
    };
    const { session: withAnswer } = submitQuestionAnswer(updated, '__SURRENDER__');
    onSessionChange(withAnswer);
  };

  const handleStandardSubmit = (submission: string) => {
    const { session: nextSession, evaluation } = submitQuestionAnswer(session, submission);
    setLastEvaluation(evaluation);
    onSessionChange(nextSession);
  };

  const handleStandardSurrender = () => {
    const { session: nextSession, evaluation } = submitQuestionAnswer(session, '__SURRENDER__');
    setLastEvaluation({
      ...evaluation,
      feedbackTitle: 'Answer Revealed',
    });
    onSessionChange(nextSession);
  };

  const handleSkipAssetError = () => {
    // Advance without recording an incorrect answer so player is never penalized.
    setLastEvaluation(null);
    onSessionChange(advanceSession(session));
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.5rem',
          paddingBottom: '0.65rem',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span className="badge badge-cyan" style={{ textTransform: 'capitalize' }}>
            {currentQuestion.category}
          </span>
          <span className="badge badge-blue">
            Question {session.currentIndex + 1} / {session.questions.length}
          </span>
          <span className="badge badge-blue" style={{ textTransform: 'capitalize' }}>
            {currentQuestion.difficulty}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span className="mono" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Score: {summary.correctCount}/{summary.answeredCount}
          </span>
          <button type="button" className="btn" onClick={onExitHome}>
            <Home size={14} />
            Home
          </button>
        </div>
      </div>

      {currentQuestion.category === 'classic' ? (
        <ClassicBoard
          question={currentQuestion}
          guesses={session.classicGuessesByQuestion?.[currentQuestion.id] ?? []}
          surrendered={Boolean(session.surrenderedByQuestion?.[currentQuestion.id])}
          revealedHints={revealedHints}
          onAddGuess={handleClassicGuess}
          onSurrender={handleClassicSurrender}
          onRevealHint={handleRevealHint}
          onAdvance={handleAdvance}
          isLastQuestion={isLastQuestion}
        />
      ) : (
        <StandardQuestionView
          key={currentQuestion.id}
          question={currentQuestion}
          revealedHints={revealedHints}
          {...(answeredRecord ? { answeredRecord } : {})}
          evaluation={lastEvaluation}
          onSubmitAnswer={handleStandardSubmit}
          onRevealHint={handleRevealHint}
          onSurrender={handleStandardSurrender}
          onSkipAssetError={handleSkipAssetError}
          onAdvance={handleAdvance}
          isLastQuestion={isLastQuestion}
        />
      )}
    </div>
  );
}
