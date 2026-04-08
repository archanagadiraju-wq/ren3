import React from 'react';
import ConfidenceBar from './ConfidenceBar';
import CitationChip from './CitationChip';

interface AIBubbleProps {
  content: string;
  confidence: number;
  citations: string[];
  onViewSources?: () => void;
  onSaveArtifact?: () => void;
  showConfidence?: boolean;
}

export default function AIBubble({
  content,
  confidence,
  citations,
  onViewSources,
  onSaveArtifact,
  showConfidence = true,
}: AIBubbleProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Convert basic markdown-like bold to styled spans
  const renderContent = (text: string) => {
    return text.split('\n\n').map((para, i) => (
      <p key={i} style={{ margin: i > 0 ? '8px 0 0' : '0', fontSize: 14, lineHeight: 1.6, color: 'var(--neutral-600)' }}>
        {para.split('**').map((chunk, j) =>
          j % 2 === 1 ? <strong key={j}>{chunk}</strong> : chunk
        )}
      </p>
    ));
  };

  return (
    <div className="ai-bubble">
      <div className="bubble-meta">
        <span className="ai-badge">ReN3 AI</span>
        <span>just now</span>
      </div>

      <div className="bubble-text">{renderContent(content)}</div>

      {showConfidence && confidence > 0 && (
        <ConfidenceBar confidence={confidence} />
      )}

      {citations.length > 0 && (
        <div className="citations-row">
          {citations.map(c => (
            <CitationChip key={c} label={c} onClick={onViewSources} />
          ))}
        </div>
      )}

      {(onViewSources || onSaveArtifact) && (
        <div className="bubble-actions">
          <button className="btn btn-ghost" style={{ height: 28, fontSize: 12, padding: '0 10px' }} onClick={handleCopy}>
            {copied ? '✓ Copied' : 'Copy'}
          </button>
          {onSaveArtifact && (
            <button className="btn btn-ghost" style={{ height: 28, fontSize: 12, padding: '0 10px' }} onClick={onSaveArtifact}>
              Save as artifact
            </button>
          )}
          {onViewSources && citations.length > 0 && (
            <button className="btn btn-ghost" style={{ height: 28, fontSize: 12, padding: '0 10px', color: 'var(--teal)', borderColor: 'var(--teal)' }} onClick={onViewSources}>
              View sources
            </button>
          )}
        </div>
      )}
    </div>
  );
}
