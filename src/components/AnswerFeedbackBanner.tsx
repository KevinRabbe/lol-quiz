import { CheckCircle2, XCircle } from 'lucide-react';
import type { AnswerEvaluation } from '../types/quiz';

export interface AnswerFeedbackBannerProps {
  evaluation: AnswerEvaluation;
}

export function AnswerFeedbackBanner({ evaluation }: AnswerFeedbackBannerProps) {
  return (
    <div
      className={`feedback-banner ${evaluation.isCorrect ? 'correct' : 'incorrect'}`}
      role="status"
      aria-live="polite"
    >
      {evaluation.isCorrect ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
      <div>
        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{evaluation.feedbackTitle}</div>
        <div style={{ fontSize: '0.86rem', opacity: 0.92 }}>{evaluation.feedbackDetail}</div>
      </div>
    </div>
  );
}
