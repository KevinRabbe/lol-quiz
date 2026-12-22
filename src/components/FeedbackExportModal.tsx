import { useState } from 'react';
import { Copy, Download, X } from 'lucide-react';
import { buildFeedbackReport, type PersistedAppState } from '../persistence/storage';

export interface FeedbackExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  patchVersion: string;
  state: PersistedAppState;
}

export function FeedbackExportModal({
  isOpen,
  onClose,
  patchVersion,
  state,
}: FeedbackExportModalProps) {
  const [category, setCategory] = useState('bug');
  const [summary, setSummary] = useState('');
  const [details, setDetails] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) {
    return null;
  }

  const report = buildFeedbackReport({
    patchVersion,
    category,
    summary,
    details,
    state,
  });
  const reportJson = JSON.stringify(report, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  const handleDownload = () => {
    const blob = new Blob([reportJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lolquiz-feedback-${report.createdAt.slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Export Feedback Report">
      <div className="modal-panel">
        <div className="card-header">
          <div>
            <h2 className="card-title">Export Feedback Report</h2>
            <p className="card-subtitle">
              Generates a self-contained JSON report with patch and session metadata (no account required).
            </p>
          </div>
          <button type="button" className="btn" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div>
            <label htmlFor="fb-category" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
              Report Type
            </label>
            <select
              id="fb-category"
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="bug">Bug / Regression</option>
              <option value="data">Question / Data Issue</option>
              <option value="ux">Discord Screen-Share / UX</option>
              <option value="suggestion">Feature Suggestion</option>
            </select>
          </div>

          <div>
            <label htmlFor="fb-summary" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
              Short Summary
            </label>
            <input
              id="fb-summary"
              type="text"
              className="input"
              placeholder="e.g. Champion portrait failed to load on mobile"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="fb-details" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
              Details
            </label>
            <textarea
              id="fb-details"
              rows={3}
              className="input"
              placeholder="Steps to reproduce or expected behavior..."
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
            <button type="button" className="btn btn-primary" onClick={handleDownload}>
              <Download size={15} />
              Download JSON
            </button>
            <button type="button" className="btn btn-cyan" onClick={handleCopy}>
              <Copy size={15} />
              {copied ? 'Copied!' : 'Copy JSON'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
