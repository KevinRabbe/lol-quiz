import { useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowRight, Flag, SkipForward } from 'lucide-react';
import type { NormalizedChampion } from '../../types/dataset';
import type { AnswerEvaluation, QuizQuestion } from '../../types/quiz';
import { AnswerFeedbackBanner } from '../AnswerFeedbackBanner';
import { ChampionAutocomplete } from '../ChampionAutocomplete';
import { ProgressiveHints } from '../ProgressiveHints';

export interface StandardQuestionViewProps {
  question: QuizQuestion;
  revealedHints: number;
  answeredRecord?: { submittedValue: string; isCorrect: boolean };
  evaluation: AnswerEvaluation | null;
  onSubmitAnswer: (submission: string) => void;
  onRevealHint: () => void;
  onSurrender: () => void;
  onSkipAssetError: () => void;
  onAdvance: () => void;
  isLastQuestion: boolean;
}

export function StandardQuestionView({
  question,
  revealedHints,
  answeredRecord,
  evaluation,
  onSubmitAnswer,
  onRevealHint,
  onSurrender,
  onSkipAssetError,
  onAdvance,
  isLastQuestion,
}: StandardQuestionViewProps) {
  const [textAnswer, setTextAnswer] = useState('');
  const [imageFailed, setImageFailed] = useState(false);

  const isAnswered = Boolean(answeredRecord || evaluation);
  const isSplash = question.category === 'splash';

  // Splash progressive zoom-out based on revealedHints (0 -> initialScale, 1 -> reduced, >=2 -> 1.0 full)
  const initialScale = Number(question.metadata?.initialScale ?? 2.4);
  const originX = Number(question.metadata?.originX ?? 50);
  const originY = Number(question.metadata?.originY ?? 50);
  const currentScale =
    isAnswered || revealedHints >= 2
      ? 1
      : revealedHints === 1
        ? Math.max(1.25, initialScale * 0.62)
        : initialScale;

  const isChampionTarget =
    question.category === 'abilities' ||
    (question.category === 'splash' && question.metadata?.variant !== 'skin-from-splash');

  const handleOpenTextSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isAnswered && textAnswer.trim()) {
      onSubmitAnswer(textAnswer.trim());
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div>
          <h2 className="card-title" style={{ fontSize: '1.22rem' }}>{question.prompt}</h2>
          {question.subtitle && (
            <p className="card-subtitle" style={{ marginTop: '0.35rem', fontSize: '0.94rem', color: 'var(--text-primary)' }}>
              {question.subtitle}
            </p>
          )}
        </div>
        {!isAnswered && (
          <button type="button" className="btn" onClick={onSurrender}>
            <Flag size={15} />
            Reveal Answer
          </button>
        )}
      </div>

      {question.mediaUrl && !imageFailed && (
        isSplash ? (
          <div className="splash-viewport">
            <img
              src={question.mediaUrl}
              alt="Mystery splash artwork"
              className="splash-img"
              style={{
                transform: `scale(${currentScale})`,
                transformOrigin: `${originX}% ${originY}%`,
              }}
              onError={() => setImageFailed(true)}
            />
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <img
              src={question.mediaUrl}
              alt="Quiz visual clue"
              className="icon-preview"
              onError={() => setImageFailed(true)}
            />
          </div>
        )
      )}

      {imageFailed && (
        <div className="feedback-banner incorrect" role="alert">
          <AlertTriangle size={20} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700 }}>Artwork Failed to Load</div>
            <div style={{ fontSize: '0.85rem' }}>
              External asset could not be loaded. You can skip this question without penalty.
            </div>
          </div>
          <button type="button" className="btn btn-cyan" onClick={onSkipAssetError}>
            <SkipForward size={15} />
            Skip (No Penalty)
          </button>
        </div>
      )}

      {question.inputMode === 'multiple-choice' && question.options ? (
        <div className="mc-grid">
          {question.options.map((opt) => {
            const isSelected = answeredRecord?.submittedValue === opt.id || answeredRecord?.submittedValue === opt.label;
            const isExpected = opt.id === question.expectedAnswerId || opt.label === question.expectedAnswerLabel;
            let stateClass = '';
            if (isAnswered) {
              if (isExpected) {
                stateClass = 'correct';
              } else if (isSelected) {
                stateClass = 'incorrect';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                className={`mc-option ${stateClass}`}
                disabled={isAnswered}
                onClick={() => onSubmitAnswer(opt.id)}
              >
                {opt.imageUrl && (
                  <img
                    src={opt.imageUrl}
                    alt={opt.label}
                    className="autocomplete-portrait"
                    loading="lazy"
                  />
                )}
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{opt.label}</div>
                  {opt.subtitle && (
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                      {opt.subtitle}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ) : isChampionTarget ? (
        <ChampionAutocomplete
          key={question.id}
          onSelect={(champ: NormalizedChampion) => onSubmitAnswer(champ.name)}
          disabled={isAnswered}
        />
      ) : (
        <form onSubmit={handleOpenTextSubmit} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="input"
            style={{ flex: 1, minWidth: '220px' }}
            placeholder="Type your answer..."
            value={textAnswer}
            disabled={isAnswered}
            onChange={(e) => setTextAnswer(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={isAnswered || !textAnswer.trim()}>
            Submit
          </button>
        </form>
      )}

      <ProgressiveHints
        hints={question.hints}
        revealedCount={revealedHints}
        onRevealNext={onRevealHint}
        disabled={isAnswered}
      />

      {evaluation && <AnswerFeedbackBanner evaluation={evaluation} />}

      {answeredRecord && !evaluation && (
        <div className={`feedback-banner ${answeredRecord.isCorrect ? 'correct' : 'incorrect'}`}>
          <div>
            <div style={{ fontWeight: 700 }}>
              {answeredRecord.isCorrect ? 'Correct Answer' : 'Incorrect Answer'}
            </div>
            <div style={{ fontSize: '0.86rem' }}>
              Expected: <strong>{question.expectedAnswerLabel}</strong>
            </div>
          </div>
        </div>
      )}

      {isAnswered && (
        <div>
          <button type="button" className="btn btn-primary" onClick={onAdvance}>
            {isLastQuestion ? 'View Results' : 'Next Question'}
            <ArrowRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
