import React from 'react';

interface CitationDrawerProps {
  open: boolean;
  onClose: () => void;
  response: {
    confidence: number;
    citations: string[];
  };
}

const FAKE_EXCERPTS: Record<string, string> = {
  'Product Roadmap 2026.docx': '"…H1 initiatives include the AI assistant rollout across all enterprise tiers, targeting 10,000 seat deployments by Q2 2026…"',
  'Q1 OKRs.xlsx': '"…Key Result 3: Achieve 85% onboarding completion rate within first session for enterprise accounts signed in Q1…"',
  'Engineering Handbook.pdf': '"…Section 4.2: All new product features must pass the security checklist prior to release. ACL validation is mandatory…"',
  'Security Policy 2026.pdf': '"…AES-256 encryption is required for all OAuth tokens stored at rest. Tokens must not be logged in plain text…"',
  'ADR-001 Auth Strategy.md': '"…Decision: Use Microsoft Entra ID as the sole identity provider. All MFA enforcement delegated to org conditional access…"',
  'Incident Report 2025-11.pdf': '"…Root cause was identified as a missing index on the query_events table, causing full table scans under peak load…"',
};

function getExcerpt(name: string) {
  return FAKE_EXCERPTS[name] || '"…Relevant content found in this document regarding your query. See full document for details…"';
}

function getFileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  const icons: Record<string, string> = {
    docx: '📄', doc: '📄', pdf: '📕', xlsx: '📊',
    xls: '📊', pptx: '📊', md: '📝', figma: '🎨',
  };
  return icons[ext || ''] || '📎';
}

export default function S06_CitationDrawer({ open, onClose, response }: CitationDrawerProps) {
  const pct = Math.round(response.confidence * 100);
  const isHigh = response.confidence >= 0.75;

  const suggestions = [
    'Add Finance Q4 reports to workspace',
    'Index the full Engineering ADR library',
    'Connect Confluence knowledge base',
  ];

  return (
    <div className={`drawer ${open ? 'open' : ''}`} style={{ top: 52 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ fontSize: 17, fontWeight: 500, color: 'var(--neutral-900)' }}>Sources used</div>
        <button
          onClick={onClose}
          style={{
            width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: 'var(--border-card)', borderRadius: 6, background: 'transparent',
            cursor: 'pointer', color: 'var(--neutral-400)', fontSize: 16,
          }}
        >×</button>
      </div>

      {/* Confidence score */}
      <div style={{
        padding: 20,
        background: isHigh ? 'var(--teal-light)' : 'var(--amber-bg)',
        borderRadius: 'var(--radius-card)',
        marginBottom: 20,
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 40, fontWeight: 600, color: isHigh ? 'var(--teal)' : 'var(--amber-text)' }}>
          {pct}%
        </div>
        <div style={{ marginTop: 8, height: 4, background: 'rgba(0,0,0,0.1)', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${pct}%`,
            background: isHigh ? 'var(--teal)' : 'var(--amber-text)',
            borderRadius: 2,
            transition: 'width 0.3s ease',
          }} />
        </div>
        <div style={{ marginTop: 8, fontSize: 13, fontWeight: 500, color: isHigh ? 'var(--teal)' : 'var(--amber-text)' }}>
          {isHigh ? 'High confidence' : 'Review recommended'}
        </div>
        <div style={{ fontSize: 12, color: isHigh ? 'var(--teal)' : 'var(--amber-text)', opacity: 0.8, marginTop: 4 }}>
          Based on {response.citations.length} source{response.citations.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Citations */}
      <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--neutral-400)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
        Cited documents
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
        {response.citations.map(cite => (
          <div
            key={cite}
            style={{
              borderLeft: '3px solid var(--teal)',
              paddingLeft: 12,
              paddingTop: 4,
              paddingBottom: 4,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <span style={{ fontSize: 14 }}>{getFileIcon(cite)}</span>
              <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--neutral-900)' }}>{cite}</span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--neutral-400)', lineHeight: 1.5, fontStyle: 'italic' }}>
              {getExcerpt(cite)}
            </div>
            <button style={{
              marginTop: 8, fontSize: 11, color: 'var(--teal)', background: 'none',
              border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'var(--font-sans)',
            }}>
              View full document →
            </button>
          </div>
        ))}
      </div>

      {/* Improve section for low confidence */}
      {!isHigh && (
        <div style={{
          padding: 16,
          background: 'var(--amber-bg)',
          borderRadius: 'var(--radius-card)',
          border: '1px solid var(--amber-text)',
        }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--amber-text)', marginBottom: 12 }}>
            To improve this answer
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {suggestions.map(s => (
              <button
                key={s}
                style={{
                  padding: '8px 12px',
                  background: 'var(--white)',
                  border: '1px solid var(--amber-text)',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: 12,
                  color: 'var(--amber-text)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-sans)',
                  textAlign: 'left',
                  transition: 'all var(--transition)',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--amber-bg)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--white)'; }}
              >
                + {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Metadata */}
      <div style={{ marginTop: 24, paddingTop: 16, borderTop: 'var(--border-card)' }}>
        <div className="text-muted">Response generated just now</div>
        <div className="text-muted" style={{ marginTop: 4 }}>Model: ReN3 AI v2.1</div>
      </div>
    </div>
  );
}
