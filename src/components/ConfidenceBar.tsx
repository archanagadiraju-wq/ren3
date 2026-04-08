import React from 'react';

interface ConfidenceBarProps {
  confidence: number; // 0-1
}

export default function ConfidenceBar({ confidence }: ConfidenceBarProps) {
  const pct = Math.round(confidence * 100);
  const isHigh = confidence >= 0.75;

  return (
    <div className="confidence-bar-wrap">
      <div style={{ height: 4, background: 'var(--neutral-200)', borderRadius: 2, overflow: 'hidden' }}>
        <div
          className={`confidence-bar ${isHigh ? 'high' : 'low'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="confidence-label" style={{ color: isHigh ? 'var(--neutral-400)' : 'var(--amber-text)' }}>
        {pct}% confidence {!isHigh && '— review recommended'}
      </div>
    </div>
  );
}
