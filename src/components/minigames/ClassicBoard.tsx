import { useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Flag } from 'lucide-react';
import { getChampionById } from '../../data/datasetLoader';
import { compareClassicGuess } from '../../minigames/classic';
import type { NormalizedChampion } from '../../types/dataset';
import type { QuizQuestion } from '../../types/quiz';
import { ChampionAutocomplete } from '../ChampionAutocomplete';
import { ProgressiveHints } from '../ProgressiveHints';

export interface ClassicBoardProps {
  question: QuizQuestion;
  guesses: string[];
  surrendered: boolean;
  revealedHints: number;
  onAddGuess: (championId: string) => void;
  onSurrender: () => void;
  onRevealHint: () => void;
  onAdvance: () => void;
  isLastQuestion: boolean;
}

export function ClassicBoard({
  question,
  guesses,
  surrendered,
  revealedHints,
  onAddGuess,
  onSurrender,
  onRevealHint,
  onAdvance,
  isLastQuestion,
}: ClassicBoardProps) {
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  const targetId = question.expectedAnswerId;
  const rows = guesses
    .map((id) => compareClassicGuess(id, targetId))
    .reverse();

  const isSolved = rows.some((r) => r.isTarget);
  const isFinished = isSolved || surrendered;
  const targetChamp = getChampionById(targetId);

  const handleSelect = (champ: NormalizedChampion) => {
    if (isFinished) {
      return;
    }
    if (guesses.includes(champ.id)) {
      setDuplicateWarning(`${champ.name} has already been guessed.`);
      return;
    }
    setDuplicateWarning(null);
    onAddGuess(champ.id);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <h2 className="card-title" style={{ fontSize: '1.2rem' }}>{question.prompt}</h2>
          {question.subtitle && <p className="card-subtitle">{question.subtitle}</p>}
        </div>
        {!isFinished && (
          <button type="button" className="btn" onClick={onSurrender}>
            <Flag size={15} />
            Surrender
          </button>
        )}
      </div>

      {!isFinished && (
        <ChampionAutocomplete
          key={`${question.id}-${guesses.length}`}
          onSelect={handleSelect}
          label={`Guess a Champion (${guesses.length} guess${guesses.length === 1 ? '' : 'es'})`}
        />
      )}

      {duplicateWarning && (
        <div className="badge badge-warning" role="status">
          {duplicateWarning}
        </div>
      )}

      <ProgressiveHints
        hints={question.hints}
        revealedCount={revealedHints}
        onRevealNext={onRevealHint}
        disabled={isFinished}
      />

      {isFinished && (
        <div className={`feedback-banner ${isSolved ? 'correct' : 'incorrect'}`} role="status">
          {targetChamp && (
            <img
              src={targetChamp.portraitUrl}
              alt={targetChamp.name}
              className="autocomplete-portrait"
            />
          )}
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: '1rem' }}>
              {isSolved
                ? `Solved in ${guesses.length} guess${guesses.length === 1 ? '' : 'es'}!`
                : 'Round Surrendered'}
            </div>
            <div style={{ fontSize: '0.88rem' }}>
              Target Champion: <strong>{question.expectedAnswerLabel}</strong>
              {targetChamp ? ` — ${targetChamp.title}` : ''}
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={onAdvance}>
            {isLastQuestion ? 'View Results' : 'Next Question'}
            <ArrowRight size={15} />
          </button>
        </div>
      )}

      {rows.length > 0 && (
        <div className="classic-grid-wrap">
          <table className="classic-grid">
            <thead>
              <tr>
                <th>Champion</th>
                <th>Class</th>
                <th>Position(s)</th>
                <th>Region</th>
                <th>Resource</th>
                <th>Range</th>
                <th>Release</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.championId}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
                      <img
                        src={row.portraitUrl}
                        alt={row.championName}
                        className="autocomplete-portrait"
                      />
                      <span>{row.championName}</span>
                    </div>
                  </td>
                  <td>
                    <div className={`classic-cell ${row.tags.status}`}>
                      {row.tags.value.join(', ')}
                    </div>
                  </td>
                  <td>
                    <div className={`classic-cell ${row.positions.status}`}>
                      {row.positions.value.join(', ')}
                    </div>
                  </td>
                  <td>
                    <div className={`classic-cell ${row.region.status}`}>
                      {row.region.value}
                    </div>
                  </td>
                  <td>
                    <div className={`classic-cell ${row.resource.status}`}>
                      {row.resource.value}
                    </div>
                  </td>
                  <td>
                    <div className={`classic-cell ${row.attackType.status}`}>
                      {row.attackType.value}
                    </div>
                  </td>
                  <td>
                    <div
                      className={`classic-cell ${row.releaseYear.status}`}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}
                    >
                      <span>{row.releaseYear.value}</span>
                      {row.releaseYear.direction === 'higher' && <ArrowUp size={14} aria-label="Newer" />}
                      {row.releaseYear.direction === 'lower' && <ArrowDown size={14} aria-label="Older" />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
