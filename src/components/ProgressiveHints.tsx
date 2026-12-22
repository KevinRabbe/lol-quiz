import { Lightbulb } from 'lucide-react';
import type { HintItem } from '../types/quiz';

export interface ProgressiveHintsProps {
  hints: readonly HintItem[];
  revealedCount: number;
  onRevealNext: () => void;
  disabled?: boolean;
}

export function ProgressiveHints({
  hints,
  revealedCount,
  onRevealNext,
  disabled = false,
}: ProgressiveHintsProps) {
  const visibleHints = hints.slice(0, revealedCount);
  const canRevealMore = revealedCount < hints.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
          Progressive Hints ({revealedCount}/{hints.length})
        </span>
        <button
          type="button"
          className="btn btn-cyan"
          disabled={disabled || !canRevealMore}
          onClick={onRevealNext}
        >
          <Lightbulb size={15} />
          {canRevealMore ? `Reveal Hint ${revealedCount + 1}` : 'All Hints Revealed'}
        </button>
      </div>

      {visibleHints.length > 0 && (
        <div className="hint-list">
          {visibleHints.map((hint) => (
            <div key={hint.level} className="hint-card">
              <div style={{ fontSize: '0.75rem', color: 'var(--accent-cyan-bright)', fontWeight: 700 }}>
                {hint.label}
              </div>
              <div style={{ fontSize: '0.9rem', marginTop: '0.15rem' }}>{hint.content}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
