import { useState } from 'react';
import { RotateCcw, ArrowRight, Play } from 'lucide-react';
import { getChampions } from '../data/datasetLoader';
import { createSeededRng } from '../daily/dailyInfrastructure';
import {
  advanceSession,
  createQuizSession,
  getCurrentQuestion,
  getRevealedHintCount,
  getSessionSummary,
  revealNextHint,
  submitQuestionAnswer,
} from '../engine/quizEngine';
import type { NormalizedChampion } from '../types/dataset';
import type { AnswerEvaluation, QuizQuestion, QuizSessionState } from '../types/quiz';
import { AnswerFeedbackBanner } from './AnswerFeedbackBanner';
import { ChampionAutocomplete } from './ChampionAutocomplete';
import { ProgressiveHints } from './ProgressiveHints';

export interface EngineDiagnosticRunnerProps {
  activeSession: QuizSessionState | null;
  onSessionChange: (session: QuizSessionState | null) => void;
}

function buildDiagnosticQuestions(seed: string, count = 3): QuizQuestion[] {
  const champions = [...getChampions()];
  const rng = createSeededRng(seed);

  for (let i = champions.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = champions[i];
    const swap = champions[j];
    if (tmp && swap) {
      champions[i] = swap;
      champions[j] = tmp;
    }
  }

  return champions.slice(0, count).map((champ, idx) => ({
    id: `m01-probe-${seed}-${idx}`,
    category: 'classic',
    difficulty: 'normal',
    prompt: `Which champion holds the title "${champ.title}"?`,
    subtitle: `Foundation Engine Probe · Question ${idx + 1} of ${count}`,
    inputMode: 'open',
    hints: [
      {
        level: 1,
        label: 'Hint 1 · Primary Role & Resource',
        content: `Tags: ${champ.tags.join(', ')} · Resource: ${champ.partype || 'None'}`,
      },
      {
        level: 2,
        label: 'Hint 2 · Passive Ability',
        content: `Passive: "${champ.passive.name}"`,
      },
      {
        level: 3,
        label: 'Hint 3 · First Letter & Length',
        content: `Starts with "${champ.name.slice(0, 1)}" (${champ.name.length} characters)`,
      },
    ],
    expectedAnswerId: champ.id,
    expectedAnswerLabel: champ.name,
    acceptedAliases: [champ.id],
  }));
}

export function EngineDiagnosticRunner({
  activeSession,
  onSessionChange,
}: EngineDiagnosticRunnerProps) {
  const [lastEvaluation, setLastEvaluation] = useState<AnswerEvaluation | null>(null);

  const startNewProbe = () => {
    const seed = `probe-${Date.now()}`;
    const questions = buildDiagnosticQuestions(seed, 3);
    const session = createQuizSession({
      sessionId: seed,
      mode: 'freeplay',
      categories: ['classic'],
      difficulty: 'normal',
      answerInputMode: 'open',
      targetQuestionCount: 3,
      questions,
    });
    setLastEvaluation(null);
    onSessionChange(session);
  };

  if (!activeSession) {
    return (
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Shared Quiz Engine Probe (M01 Verification)</h2>
            <p className="card-subtitle">
              Verifies question lifecycle, portrait autocomplete, progressive hints, answer feedback,
              and local session recovery across page refreshes using live Data Dragon champions.
            </p>
          </div>
          <span className="badge badge-cyan">M01 Diagnostic</span>
        </div>
        <button type="button" className="btn btn-primary" onClick={startNewProbe}>
          <Play size={16} />
          Launch 3-Question Engine Probe
        </button>
      </div>
    );
  }

  const summary = getSessionSummary(activeSession);
  const currentQuestion = getCurrentQuestion(activeSession);

  if (summary.isComplete || !currentQuestion) {
    return (
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Engine Probe Complete</h2>
            <p className="card-subtitle">
              Session <span className="mono">{activeSession.sessionId}</span> persisted and verified.
            </p>
          </div>
          <span className="badge badge-success">
            {summary.correctCount}/{summary.totalQuestions} Correct ({summary.accuracyPercent}%)
          </span>
        </div>

        <div className="stat-strip" style={{ marginBottom: '1rem' }}>
          <div className="stat-box">
            <div className="stat-label">Questions</div>
            <div className="stat-value">{summary.totalQuestions}</div>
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

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={startNewProbe}>
            <RotateCcw size={15} />
            Run Another Probe
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setLastEvaluation(null);
              onSessionChange(null);
            }}
          >
            Clear Session
          </button>
        </div>
      </div>
    );
  }

  const alreadyAnswered = activeSession.answers.find((a) => a.questionId === currentQuestion.id);
  const revealedCount = getRevealedHintCount(activeSession, currentQuestion.id);

  const handleSelectChampion = (champ: NormalizedChampion) => {
    if (alreadyAnswered) {
      return;
    }
    const { session, evaluation } = submitQuestionAnswer(activeSession, champ.name);
    setLastEvaluation(evaluation);
    onSessionChange(session);
  };

  const handleRevealHint = () => {
    onSessionChange(revealNextHint(activeSession));
  };

  const handleNext = () => {
    setLastEvaluation(null);
    onSessionChange(advanceSession(activeSession));
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="badge badge-blue">
            Question {activeSession.currentIndex + 1} / {activeSession.questions.length}
          </span>
          <h2 className="card-title" style={{ marginTop: '0.45rem', fontSize: '1.2rem' }}>
            {currentQuestion.prompt}
          </h2>
          {currentQuestion.subtitle && (
            <p className="card-subtitle">{currentQuestion.subtitle}</p>
          )}
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setLastEvaluation(null);
            onSessionChange(null);
          }}
        >
          Reset
        </button>
      </div>

      <ChampionAutocomplete
        key={currentQuestion.id}
        onSelect={handleSelectChampion}
        disabled={Boolean(alreadyAnswered)}
      />

      <ProgressiveHints
        hints={currentQuestion.hints}
        revealedCount={revealedCount}
        onRevealNext={handleRevealHint}
        disabled={Boolean(alreadyAnswered)}
      />

      {lastEvaluation && <AnswerFeedbackBanner evaluation={lastEvaluation} />}

      {alreadyAnswered && !lastEvaluation && (
        <div className={`feedback-banner ${alreadyAnswered.isCorrect ? 'correct' : 'incorrect'}`}>
          <div>
            <div style={{ fontWeight: 700 }}>
              {alreadyAnswered.isCorrect ? 'Recovered Correct Answer' : 'Recovered Incorrect Answer'}
            </div>
            <div style={{ fontSize: '0.85rem' }}>
              Submitted: {alreadyAnswered.submittedValue} · Expected: {currentQuestion.expectedAnswerLabel}
            </div>
          </div>
        </div>
      )}

      {alreadyAnswered && (
        <div>
          <button type="button" className="btn btn-primary" onClick={handleNext}>
            {activeSession.currentIndex + 1 >= activeSession.questions.length
              ? 'Finish Probe'
              : 'Next Question'}
            <ArrowRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
