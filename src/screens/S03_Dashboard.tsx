import React, { useState } from 'react';
import { useApp, type Screen } from '../contexts/AppContext';
import { WORKSPACES, ACTION_ITEMS, type ActionItem } from '../data/mock';

function formatLastOpened(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 2) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ─── Review Modal ─────────────────────────────────────────────────────────────

function ReviewModal({ item, onClose, onDone }: {
  item: ActionItem;
  onClose: () => void;
  onDone: (decision: 'approved' | 'rejected' | 'changes') => void;
}) {
  const [annotations, setAnnotations] = useState<{ id: string; text: string; resolved: boolean }[]>([]);
  const [newAnnotation, setNewAnnotation] = useState('');
  const [decision, setDecision] = useState<'approved' | 'rejected' | 'changes' | null>(null);

  const addAnnotation = () => {
    const text = newAnnotation.trim();
    if (!text) return;
    setAnnotations(a => [...a, { id: Date.now().toString(), text, resolved: false }]);
    setNewAnnotation('');
  };

  const FILE_ICONS: Record<string, string> = {
    docx: '📄', xlsx: '📊', pptx: '📑', pdf: '📕', md: '📝',
  };
  const icon = FILE_ICONS[item.fileType || 'docx'] || '📄';

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
      onClick={onClose}
    >
      <div
        style={{ width: '100%', maxWidth: 860, maxHeight: '90vh', background: '#fff', borderRadius: 16, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 24px 64px rgba(0,0,0,0.18)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #E8E6E0', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <span style={{ fontSize: 20 }}>{icon}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#1A1A1A' }}>{item.fileName}</div>
            <div style={{ fontSize: 12, color: '#888780', marginTop: 1 }}>
              Shared by <strong style={{ color: '#444441' }}>{item.from}</strong> · {item.workspace} · {item.time}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 999, background: '#FEF3C7', color: '#92400E', fontWeight: 600, border: '1px solid #FCD34D' }}>
              ⏳ Awaiting your review
            </span>
            <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 7, border: '1px solid #E8E6E0', background: '#fff', cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888780' }}>✕</button>
          </div>
        </div>

        {/* Body: split layout */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

          {/* Left: document content */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px', borderRight: '1px solid #E8E6E0' }}>

            {/* Requester note */}
            {item.reviewNote && (
              <div style={{ padding: '12px 16px', background: '#F5F3FF', border: '1px solid #C4B5FD', borderRadius: 10, marginBottom: 20, display: 'flex', gap: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#7C3AED', color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {item.fromInitials}
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#5B21B6', marginBottom: 3 }}>{item.from} says:</div>
                  <div style={{ fontSize: 13, color: '#444441', lineHeight: 1.55 }}>{item.reviewNote}</div>
                </div>
              </div>
            )}

            {/* Document content */}
            <div style={{ fontSize: 13, color: '#1A1A1A', lineHeight: 1.8, whiteSpace: 'pre-line' }}>
              {item.outputContent}
            </div>
          </div>

          {/* Right: annotations panel */}
          <div style={{ width: 300, display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>

            {/* Annotations header */}
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #E8E6E0', flexShrink: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#1A1A1A', marginBottom: 2 }}>
                Annotations
              </div>
              <div style={{ fontSize: 11, color: '#888780' }}>
                Add comments or flags before deciding
              </div>
            </div>

            {/* Annotation list */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {annotations.length === 0 && (
                <div style={{ textAlign: 'center', padding: '20px 0', color: '#B8B5AE', fontSize: 12 }}>
                  No annotations yet
                </div>
              )}
              {annotations.map(a => (
                <div key={a.id} style={{ padding: '9px 12px', background: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: 8, position: 'relative' }}>
                  <div style={{ fontSize: 12, color: '#444441', lineHeight: 1.45 }}>{a.text}</div>
                  <button
                    onClick={() => setAnnotations(prev => prev.map(x => x.id === a.id ? { ...x, resolved: true } : x).filter(x => !x.resolved))}
                    style={{ position: 'absolute', top: 6, right: 8, background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, color: '#B8B5AE' }}
                    title="Resolve"
                  >✓</button>
                </div>
              ))}
            </div>

            {/* Add annotation */}
            <div style={{ padding: '12px 16px', borderTop: '1px solid #E8E6E0', flexShrink: 0 }}>
              <textarea
                value={newAnnotation}
                onChange={e => setNewAnnotation(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addAnnotation(); } }}
                placeholder="Add a comment or flag an issue…"
                style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #DDD6FE', fontSize: 12, resize: 'none', minHeight: 64, fontFamily: 'var(--font-sans)', outline: 'none', color: '#1A1A1A', boxSizing: 'border-box' }}
              />
              <button
                onClick={addAnnotation}
                disabled={!newAnnotation.trim()}
                style={{ marginTop: 6, width: '100%', padding: '7px 0', borderRadius: 7, border: 'none', background: newAnnotation.trim() ? '#EDE9FE' : '#F3F4F6', color: newAnnotation.trim() ? '#7C3AED' : '#B8B5AE', cursor: newAnnotation.trim() ? 'pointer' : 'default', fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600 }}
              >
                + Add annotation
              </button>
            </div>
          </div>
        </div>

        {/* Footer: decision bar */}
        <div style={{ padding: '14px 24px', borderTop: '1px solid #E8E6E0', background: '#FAFAF9', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div style={{ fontSize: 12, color: '#888780', marginRight: 8 }}>
            {annotations.length > 0 ? `${annotations.length} annotation${annotations.length > 1 ? 's' : ''} added` : 'Review and decide:'}
          </div>
          <button
            onClick={() => { setDecision('approved'); setTimeout(() => onDone('approved'), 200); }}
            style={{
              height: 36, padding: '0 20px', borderRadius: 8, border: 'none', cursor: 'pointer',
              background: decision === 'approved' ? '#065F46' : '#D1FAE5',
              color: decision === 'approved' ? '#fff' : '#065F46',
              fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, transition: 'all 150ms',
            }}
          >
            ✓ Approve
          </button>
          <button
            onClick={() => { setDecision('changes'); setTimeout(() => onDone('changes'), 200); }}
            style={{
              height: 36, padding: '0 20px', borderRadius: 8, border: '1px solid #DDD6FE', cursor: 'pointer',
              background: decision === 'changes' ? '#EDE9FE' : '#fff',
              color: '#5B21B6', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, transition: 'all 150ms',
            }}
          >
            ↩ Request changes
          </button>
          <button
            onClick={() => { setDecision('rejected'); setTimeout(() => onDone('rejected'), 200); }}
            style={{
              height: 36, padding: '0 20px', borderRadius: 8, border: '1px solid #FECACA', cursor: 'pointer',
              background: decision === 'rejected' ? '#FEE2E2' : '#fff',
              color: '#B91C1C', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600, transition: 'all 150ms',
            }}
          >
            ✕ Reject
          </button>
          <button onClick={onClose} style={{ marginLeft: 'auto', height: 36, padding: '0 16px', borderRadius: 8, border: '1px solid #E8E6E0', background: '#fff', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 13, color: '#888780' }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Action card ──────────────────────────────────────────────────────────────

function ActionCard({ item, onDismiss, onReview, onResume, onGrant, onDeny }: {
  item: ActionItem;
  onDismiss: () => void;
  onReview: () => void;
  onResume: () => void;
  onGrant: () => void;
  onDeny: () => void;
}) {
  const TYPE_META = {
    review_request: { icon: '📋', label: 'Review request', color: '#5B21B6', bg: '#F5F3FF', border: '#C4B5FD' },
    access_request: { icon: '🔑', label: 'Access request', color: '#065F46', bg: '#F0FDF4', border: '#86EFAC' },
    incomplete_job: { icon: '⏸', label: 'Incomplete job', color: '#92400E', bg: '#FFFBEB', border: '#FCD34D' },
  };
  const meta = TYPE_META[item.type];

  return (
    <div style={{
      background: '#fff', border: `1px solid ${item.urgent ? '#FCA5A5' : '#E8E6E0'}`,
      borderRadius: 12, overflow: 'hidden',
      boxShadow: item.urgent ? '0 0 0 3px rgba(252,165,165,0.25)' : '0 1px 4px rgba(0,0,0,0.05)',
    }}>
      {/* Top bar */}
      <div style={{ padding: '10px 14px', background: meta.bg, borderBottom: `1px solid ${meta.border}`, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 14 }}>{meta.icon}</span>
        <span style={{ fontSize: 11, fontWeight: 700, color: meta.color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{meta.label}</span>
        {item.urgent && (
          <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 7px', borderRadius: 999, background: '#FEE2E2', color: '#B91C1C', border: '1px solid #FECACA', marginLeft: 2 }}>
            Urgent
          </span>
        )}
        <span style={{ marginLeft: 'auto', fontSize: 11, color: '#888780' }}>{item.time}</span>
        <button onClick={onDismiss} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#B8B5AE', fontSize: 13, padding: '0 0 0 4px', lineHeight: 1 }} title="Dismiss">✕</button>
      </div>

      <div style={{ padding: '14px 16px' }}>
        {/* Who */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <div style={{ width: 30, height: 30, borderRadius: '50%', background: '#EDE9FE', color: '#7C3AED', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {item.fromInitials}
          </div>
          <div>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#1A1A1A' }}>{item.from}</span>
            <span style={{ fontSize: 12, color: '#888780' }}> in </span>
            <span style={{ fontSize: 12, color: '#444441', fontWeight: 500 }}>{item.workspace}</span>
          </div>
        </div>

        {/* Content by type */}
        {item.type === 'review_request' && (
          <>
            <div style={{ fontSize: 13, color: '#444441', marginBottom: 8, lineHeight: 1.5 }}>
              Requested your review on <strong style={{ color: '#1A1A1A' }}>{item.fileName}</strong>
            </div>
            {item.reviewNote && (
              <div style={{ fontSize: 12, color: '#6D28D9', background: '#F5F3FF', padding: '8px 10px', borderRadius: 7, marginBottom: 12, lineHeight: 1.5, fontStyle: 'italic' }}>
                "{item.reviewNote.length > 120 ? item.reviewNote.slice(0, 120) + '…' : item.reviewNote}"
              </div>
            )}
            <button
              onClick={onReview}
              style={{ width: '100%', padding: '9px 0', borderRadius: 8, border: 'none', background: '#7C3AED', color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600 }}
            >
              Open & Review →
            </button>
          </>
        )}

        {item.type === 'access_request' && (
          <>
            <div style={{ fontSize: 13, color: '#444441', marginBottom: 8, lineHeight: 1.5 }}>
              Requested access to <strong style={{ color: '#1A1A1A' }}>{item.requestedFile}</strong>
            </div>
            {item.requestReason && (
              <div style={{ fontSize: 12, color: '#374151', background: '#F0FDF4', padding: '8px 10px', borderRadius: 7, marginBottom: 12, lineHeight: 1.5 }}>
                <strong>Reason:</strong> {item.requestReason}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={onGrant}
                style={{ flex: 1, padding: '8px 0', borderRadius: 8, border: 'none', background: '#D1FAE5', color: '#065F46', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600 }}
              >
                ✓ Grant access
              </button>
              <button
                onClick={onDeny}
                style={{ flex: 1, padding: '8px 0', borderRadius: 8, border: '1px solid #FECACA', background: '#fff', color: '#B91C1C', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600 }}
              >
                ✕ Deny
              </button>
            </div>
          </>
        )}

        {item.type === 'incomplete_job' && (
          <>
            <div style={{ fontSize: 13, color: '#444441', marginBottom: 8, lineHeight: 1.5 }}>
              <strong style={{ color: '#1A1A1A' }}>{item.jobTitle}</strong>
              <span style={{ color: '#888780' }}> was left at </span>
              <span style={{ color: '#92400E', fontWeight: 500 }}>{item.jobStage === 'plan_ready' ? 'plan review' : 'execution'}</span>
            </div>
            {item.jobProgress !== undefined && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#888780', marginBottom: 4 }}>
                  <span>Progress</span><span>{item.jobProgress}%</span>
                </div>
                <div style={{ height: 4, background: '#F3F4F6', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${item.jobProgress}%`, background: 'linear-gradient(90deg, #7C3AED, #D946EF)', borderRadius: 999 }} />
                </div>
              </div>
            )}
            {item.jobPrompt && (
              <div style={{ fontSize: 11, color: '#888780', background: '#FFFBEB', padding: '7px 10px', borderRadius: 7, marginBottom: 12, lineHeight: 1.45 }}>
                {item.jobPrompt.length > 100 ? item.jobPrompt.slice(0, 100) + '…' : item.jobPrompt}
              </div>
            )}
            <button
              onClick={onResume}
              style={{ width: '100%', padding: '9px 0', borderRadius: 8, border: 'none', background: '#FEF3C7', color: '#92400E', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600 }}
            >
              ▶ Resume job
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Create Workspace Modal ───────────────────────────────────────────────────

function CreateWorkspaceModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string) => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const TEMPLATES = ['Vendor Management', 'Legal & Compliance', 'Product Research', 'Sales Enablement', 'Engineering'];
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={onClose}>
      <div style={{ width: '100%', maxWidth: 480, background: '#fff', borderRadius: 16, overflow: 'hidden', boxShadow: '0 24px 64px rgba(0,0,0,0.16)' }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid #E8E6E0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 16, fontWeight: 600, color: '#1A1A1A' }}>Create workspace</div>
          <button onClick={onClose} style={{ width: 28, height: 28, borderRadius: 6, border: '1px solid #E8E6E0', background: '#fff', cursor: 'pointer', fontSize: 13, color: '#888780' }}>✕</button>
        </div>
        <div style={{ padding: '20px 24px' }}>
          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label">Workspace name</label>
            <input className="form-input" placeholder='e.g. "Legal & Compliance"' value={name} onChange={e => setName(e.target.value)} autoFocus />
          </div>
          <div className="form-group" style={{ marginBottom: 16 }}>
            <label className="form-label">Description <span style={{ color: '#B8B5AE', fontWeight: 400 }}>(optional)</span></label>
            <textarea className="form-input form-textarea" placeholder="What will this workspace be used for?" value={description} onChange={e => setDescription(e.target.value)} style={{ minHeight: 72 }} />
          </div>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Or start from a template</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {TEMPLATES.map(t => (
                <button key={t} onClick={() => setName(t)} style={{ padding: '5px 12px', borderRadius: 999, border: `1px solid ${name === t ? '#7C3AED' : '#E8E6E0'}`, background: name === t ? '#EDE9FE' : '#fff', color: name === t ? '#7C3AED' : '#444441', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500 }}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={!name.trim()} onClick={() => { onCreate(name.trim()); onClose(); }}>Create workspace →</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Getting Started view ─────────────────────────────────────────────────────

function GettingStarted({ onCreateWorkspace, onOpenWorkspace, onNavigate }: {
  onCreateWorkspace: () => void;
  onOpenWorkspace: () => void;
  onNavigate: (screen: Screen) => void;
}) {
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const [activeStep, setActiveStep] = useState(1);

  const complete = (n: number) => {
    setCompleted(prev => new Set([...prev, n]));
    setActiveStep(n + 1);
  };

  const STEPS = [
    {
      n: 1,
      icon: '📂',
      title: 'Create your first workspace',
      description: "A workspace is where your team's knowledge lives. It holds your files, data sources, and AI conversations — all in one place.",
      detail: 'Think of it as a project folder with AI superpowers. Give it a clear name like "Legal & Compliance" or "Product Research".',
      cta: 'Create workspace',
      ctaStyle: { background: '#7C3AED', color: '#fff' },
      action: () => { onCreateWorkspace(); complete(1); },
    },
    {
      n: 2,
      icon: '🗄️',
      title: 'Attach data sources & add knowledge',
      description: 'Connect SharePoint, Google Drive, or other sources — or upload files directly. The AI will index everything so it can answer questions from your actual data.',
      detail: 'Supported: SharePoint, Google Drive, NFS shares, Jira, Slack, direct file upload (PDF, DOCX, XLSX, PPTX, CSV, MD).',
      cta: 'Add knowledge',
      ctaStyle: { background: '#7C3AED', color: '#fff' },
      action: () => { onOpenWorkspace(); complete(2); },
    },
    {
      n: 3,
      icon: '👥',
      title: 'Invite your team',
      description: 'Add colleagues to your workspace with fine-grained permissions. Control who can add files, run AI queries, review outputs, or create automations.',
      detail: 'Members receive an email invite. Roles: Workspace Admin (full control), Member (query + upload), Reviewer (read + approve only).',
      cta: 'Invite members',
      ctaStyle: { background: '#7C3AED', color: '#fff' },
      action: () => { onOpenWorkspace(); complete(3); },
    },
    {
      n: 4,
      icon: '✦',
      title: 'Ask the AI anything',
      description: 'Open the AI assistant in your workspace and start a conversation. Ask questions, request reports, or set up automated workflows — all grounded in your organisation\'s data.',
      detail: 'Try: "Summarise the key risks in our Q3 vendor contracts" or "Generate a compliance gap analysis against ISO 27001".',
      cta: 'Start a conversation',
      ctaStyle: { background: 'linear-gradient(135deg, #7C3AED 0%, #D946EF 100%)', color: '#fff' },
      action: () => { onOpenWorkspace(); complete(4); },
    },
  ];

  const allDone = completed.size >= 4;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>

      {/* Hero */}
      <div style={{ textAlign: 'center', marginBottom: 48, padding: '0 20px' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, borderRadius: 16, background: 'linear-gradient(135deg, #7C3AED, #D946EF)', marginBottom: 16 }}>
          <span style={{ fontSize: 26 }}>✦</span>
        </div>
        <h2 style={{ fontSize: 26, fontWeight: 600, color: '#1A1A1A', marginBottom: 8 }}>Welcome to ReN3</h2>
        <p style={{ fontSize: 15, color: '#888780', lineHeight: 1.6, maxWidth: 480, margin: '0 auto' }}>
          ReN3 connects your organisation's knowledge to an AI assistant that gives you accurate, cited answers. Follow these steps to get started.
        </p>
        {allDone && (
          <div style={{ marginTop: 16, display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: '#D1FAE5', borderRadius: 999, fontSize: 13, fontWeight: 600, color: '#065F46' }}>
            🎉 You're all set! Head to your workspace to start.
          </div>
        )}
      </div>

      {/* Progress track */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 40, gap: 0 }}>
        {STEPS.map((step, idx) => {
          const done = completed.has(step.n);
          const active = activeStep === step.n && !done;
          return (
            <React.Fragment key={step.n}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }} onClick={() => setActiveStep(step.n)}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, transition: 'all 250ms', background: done ? '#7C3AED' : active ? '#fff' : '#F3F4F6', color: done ? '#fff' : active ? '#7C3AED' : '#B8B5AE', border: active ? '2px solid #7C3AED' : done ? 'none' : '2px solid #E8E6E0', boxShadow: active ? '0 0 0 4px rgba(124,58,237,0.12)' : 'none' }}>
                  {done ? '✓' : step.n}
                </div>
                <div style={{ fontSize: 10, marginTop: 5, fontWeight: active || done ? 600 : 400, color: done ? '#7C3AED' : active ? '#7C3AED' : '#B8B5AE', whiteSpace: 'nowrap' }}>
                  {['Workspace', 'Knowledge', 'Team', 'Ask AI'][idx]}
                </div>
              </div>
              {idx < 3 && (
                <div style={{ height: 2, width: 80, background: completed.has(step.n) ? '#7C3AED' : '#E8E6E0', margin: '0 0 18px', transition: 'background 400ms' }} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Step cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {STEPS.map(step => {
          const done = completed.has(step.n);
          const active = activeStep === step.n;
          const locked = step.n > 1 && !completed.has(step.n - 1) && !done;

          return (
            <div
              key={step.n}
              onClick={() => !locked && setActiveStep(step.n)}
              style={{
                background: '#fff', borderRadius: 14, overflow: 'hidden',
                border: active ? '1.5px solid #C4B5FD' : done ? '1px solid #DDD6FE' : '1px solid #E8E6E0',
                boxShadow: active ? '0 4px 20px rgba(124,58,237,0.10)' : '0 1px 4px rgba(0,0,0,0.04)',
                opacity: locked ? 0.5 : 1,
                cursor: locked ? 'default' : 'pointer',
                transition: 'all 200ms ease',
              }}
            >
              {/* Card header — always visible */}
              <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                {/* Step circle */}
                <div style={{ width: 40, height: 40, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: done ? '#EDE9FE' : active ? 'linear-gradient(135deg, #7C3AED, #D946EF)' : '#F3F4F6', fontSize: 20, transition: 'all 250ms' }}>
                  {done ? '✓' : step.icon}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: done ? '#6D28D9' : active ? '#1A1A1A' : '#888780' }}>
                      Step {step.n} — {step.title}
                    </span>
                    {done && <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 7px', borderRadius: 999, background: '#D1FAE5', color: '#065F46' }}>Done</span>}
                    {locked && <span style={{ fontSize: 10, color: '#B8B5AE' }}>Complete step {step.n - 1} first</span>}
                  </div>
                  {!active && !done && (
                    <div style={{ fontSize: 12, color: '#B8B5AE', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {step.description.slice(0, 80)}…
                    </div>
                  )}
                  {done && (
                    <div style={{ fontSize: 12, color: '#6D28D9', marginTop: 2 }}>Completed</div>
                  )}
                </div>

                <div style={{ fontSize: 13, color: '#C4B5FD', flexShrink: 0 }}>{active ? '▲' : '▶'}</div>
              </div>

              {/* Expanded body */}
              {active && !done && (
                <div style={{ padding: '0 20px 20px', borderTop: '1px solid #EDE9FE' }}>
                  <p style={{ fontSize: 14, color: '#444441', lineHeight: 1.65, margin: '14px 0 10px' }}>
                    {step.description}
                  </p>
                  <div style={{ padding: '10px 14px', background: '#F8F7F4', borderRadius: 8, borderLeft: '3px solid #C4B5FD', marginBottom: 16 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#7C3AED', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>Tip</div>
                    <div style={{ fontSize: 12, color: '#444441', lineHeight: 1.55 }}>{step.detail}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <button
                      onClick={e => { e.stopPropagation(); step.action(); }}
                      style={{ padding: '10px 24px', borderRadius: 9, border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 700, background: step.ctaStyle.background, color: step.ctaStyle.color, boxShadow: '0 2px 8px rgba(124,58,237,0.2)' }}
                    >
                      {step.cta} →
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); complete(step.n); }}
                      style={{ padding: '10px 16px', borderRadius: 9, border: '1px solid #E8E6E0', background: '#fff', color: '#888780', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 12 }}
                    >
                      Mark as done
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom CTA when all done */}
      {allDone && (
        <div style={{ marginTop: 32, textAlign: 'center', padding: '28px 32px', background: 'linear-gradient(135deg, #7C3AED 0%, #D946EF 100%)', borderRadius: 16 }}>
          <div style={{ fontSize: 22, marginBottom: 8 }}>🎉</div>
          <div style={{ fontSize: 17, fontWeight: 600, color: '#fff', marginBottom: 6 }}>You're ready to go!</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)', marginBottom: 18 }}>Your workspace is set up. Start asking the AI questions grounded in your organisation's data.</div>
          <button onClick={onOpenWorkspace} style={{ padding: '11px 28px', borderRadius: 10, border: 'none', background: '#fff', color: '#7C3AED', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 700 }}>
            Open my workspace →
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export default function S03_Dashboard() {
  const { currentPersona, setCurrentScreen, setCurrentWorkspaceId, showToast } = useApp();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const canCreateWorkspace =
    currentPersona.role === 'TENANT_ADMIN' || currentPersona.role === 'WORKSPACE_ADMIN';

  const sortedWorkspaces = [...WORKSPACES].sort(
    (a, b) => b.lastOpened.getTime() - a.lastOpened.getTime()
  );

  const [items, setItems] = useState<ActionItem[]>(ACTION_ITEMS);
  const [reviewItem, setReviewItem] = useState<ActionItem | null>(null);
  // 'overview' for returning users; 'start' for first-time. Auto-detect: no workspaces → start
  const hasWorkspaces = WORKSPACES.length > 0;
  const [activeTab, setActiveTab] = useState<'overview' | 'start'>(hasWorkspaces ? 'overview' : 'start');
  const [showCreateWs, setShowCreateWs] = useState(false);

  const dismiss = (id: string) => setItems(prev => prev.filter(x => x.id !== id));

  const handleOpen = (wsId: string) => {
    setCurrentWorkspaceId(wsId);
    setCurrentScreen('workspace');
  };

  const openFirstWorkspace = () => {
    if (WORKSPACES.length > 0) {
      setCurrentWorkspaceId(WORKSPACES[0].id);
      setCurrentScreen('workspace');
    }
  };

  const urgentCount = items.filter(x => x.urgent).length;

  return (
    <div style={{ display: 'flex', flex: 1, flexDirection: 'column', minHeight: 0 }}>
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div className="page-container">

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
            <div>
              <h1 style={{ fontSize: 32, fontWeight: 500, color: '#1A1A1A', marginBottom: 4 }}>
                {greeting}, {currentPersona.name.split(' ')[0]}
              </h1>
              <p style={{ fontSize: 14, color: '#888780' }}>
                {activeTab === 'start'
                  ? 'Follow the steps below to set up your first workspace'
                  : items.length > 0
                    ? `You have ${items.length} item${items.length > 1 ? 's' : ''} requiring your attention${urgentCount > 0 ? `, ${urgentCount} urgent` : ''}`
                    : 'All caught up — nothing needs your attention right now'}
              </p>
            </div>
            {canCreateWorkspace && activeTab === 'overview' && (
              <button className="btn btn-primary" style={{ marginTop: 4 }} onClick={() => setShowCreateWs(true)}>
                + New workspace
              </button>
            )}
          </div>

          {/* Tab bar */}
          <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #E8E6E0', marginBottom: 28 }}>
            {[
              { id: 'overview' as const, label: 'Overview', show: true },
              { id: 'start' as const, label: 'Getting started', show: true },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '10px 20px', border: 'none', background: 'transparent', cursor: 'pointer',
                  fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: activeTab === tab.id ? 600 : 400,
                  color: activeTab === tab.id ? '#7C3AED' : '#888780',
                  borderBottom: activeTab === tab.id ? '2px solid #7C3AED' : '2px solid transparent',
                  marginBottom: -1, transition: 'all 150ms ease',
                }}
              >
                {tab.label}
                {tab.id === 'start' && !hasWorkspaces && (
                  <span style={{ marginLeft: 6, fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 999, background: '#EDE9FE', color: '#7C3AED' }}>New</span>
                )}
              </button>
            ))}
          </div>

          {/* ── Getting started tab ── */}
          {activeTab === 'start' && (
            <GettingStarted
              onCreateWorkspace={() => setShowCreateWs(true)}
              onOpenWorkspace={openFirstWorkspace}
              onNavigate={setCurrentScreen}
            />
          )}

          {/* ── Overview tab ── */}
          {activeTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 32, alignItems: 'start' }}>

            {/* Left: Workspace table */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <h2 style={{ fontSize: 17, fontWeight: 500, color: '#1A1A1A' }}>Your workspaces</h2>
                <span style={{ fontSize: 12, color: '#888780' }}>{WORKSPACES.length} total</span>
              </div>

              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Workspace</th>
                      <th style={thStyle}>Members</th>
                      <th style={thStyle}>Last opened</th>
                      <th style={{ ...thStyle, textAlign: 'right' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedWorkspaces.map((ws, i) => (
                      <tr
                        key={ws.id}
                        style={{ borderTop: i === 0 ? 'none' : '1px solid #D3D1C7', transition: 'background 150ms ease', cursor: 'default' }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#F8F7F4')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                      >
                        <td style={{ padding: '14px 20px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: ws.owned ? '#7C3AED' : ws.aiActive ? '#D946EF' : '#D3D1C7' }} title={ws.owned ? 'Your workspace' : ws.aiActive ? 'AI active' : 'Member'} />
                            <span style={{ fontWeight: 500, color: '#1A1A1A' }}>{ws.name}</span>
                            {ws.owned && <span style={{ fontSize: 11, fontWeight: 500, padding: '1px 7px', borderRadius: 999, background: '#EDE9FE', color: '#7C3AED' }}>Owner</span>}
                            {ws.aiActive && <span style={{ fontSize: 11, fontWeight: 500, padding: '1px 7px', borderRadius: 999, background: '#F5F3FF', color: '#6D28D9' }}>AI active</span>}
                            {/* Action indicator */}
                            {items.some(x => x.workspace === ws.name) && (
                              <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 999, background: '#FEE2E2', color: '#B91C1C' }}>
                                {items.filter(x => x.workspace === ws.name).length} action{items.filter(x => x.workspace === ws.name).length > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: '14px 20px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{ display: 'flex', marginRight: 6 }}>
                              {ws.memberNames.slice(0, 3).map((name, idx) => (
                                <div key={idx} title={name} style={{ width: 26, height: 26, borderRadius: '50%', background: idx === 0 ? '#EDE9FE' : idx === 1 ? '#F5F3FF' : '#F8F7F4', color: idx === 0 ? '#7C3AED' : idx === 1 ? '#6D28D9' : '#888780', fontSize: 10, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff', marginLeft: idx === 0 ? 0 : -8, zIndex: 3 - idx, position: 'relative' }}>
                                  {name.startsWith('+') ? name : name.split(' ').map(p => p[0]).join('').slice(0, 2)}
                                </div>
                              ))}
                            </div>
                            <span style={{ fontSize: 13, color: '#888780' }}>{ws.memberCount} member{ws.memberCount !== 1 ? 's' : ''}</span>
                          </div>
                        </td>
                        <td style={{ padding: '14px 20px', color: '#888780', fontSize: 13, whiteSpace: 'nowrap' }}>
                          {formatLastOpened(ws.lastOpened)}
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                          <button className="btn btn-secondary" style={{ height: 32, padding: '0 14px', fontSize: 13 }} onClick={() => handleOpen(ws.id)}>
                            Open →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right: Action inbox */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <h2 style={{ fontSize: 17, fontWeight: 500, color: '#1A1A1A' }}>Action required</h2>
                  {items.length > 0 && (
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: urgentCount > 0 ? '#FEE2E2' : '#EDE9FE', color: urgentCount > 0 ? '#B91C1C' : '#7C3AED' }}>
                      {items.length}
                    </span>
                  )}
                </div>
                {items.length > 0 && (
                  <button onClick={() => setItems([])} style={{ fontSize: 11, color: '#888780', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    Clear all
                  </button>
                )}
              </div>

              {items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', background: '#fff', borderRadius: 12, border: '1px solid #E8E6E0' }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>✓</div>
                  <div style={{ fontSize: 13, color: '#888780' }}>All done — nothing needs your attention</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {/* Sort: urgent first */}
                  {[...items].sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0)).map(item => (
                    <ActionCard
                      key={item.id}
                      item={item}
                      onDismiss={() => dismiss(item.id)}
                      onReview={() => setReviewItem(item)}
                      onResume={() => { showToast(`Resuming "${item.jobTitle}" — opening workspace`); setCurrentScreen('workspace'); }}
                      onGrant={() => { showToast(`Access granted to ${item.requestedFile} for ${item.from}`); dismiss(item.id); }}
                      onDeny={() => { showToast(`Access denied — ${item.from} will be notified`); dismiss(item.id); }}
                    />
                  ))}
                </div>
              )}

              {/* Quick actions */}
              <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#B8B5AE', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
                  Quick access
                </div>
                {[
                  { icon: '⚙', label: 'View automations', screen: 'monitor' as const },
                  { icon: '📚', label: 'Library', screen: 'library' as const },
                  ...(currentPersona.role === 'TENANT_ADMIN'
                    ? [{ icon: '🛡', label: 'Admin console', screen: 'admin' as const }]
                    : []),
                ].map(action => (
                  <button key={action.label} onClick={() => setCurrentScreen(action.screen)} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '9px 12px', border: '1px solid #E8E6E0', borderRadius: 8, background: '#fff', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 13, color: '#444441', textAlign: 'left', transition: 'all 150ms ease' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#7C3AED'; (e.currentTarget as HTMLButtonElement).style.background = '#F5F3FF'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#E8E6E0'; (e.currentTarget as HTMLButtonElement).style.background = '#fff'; }}
                  >
                    <span style={{ fontSize: 15 }}>{action.icon}</span>
                    {action.label}
                  </button>
                ))}
              </div>
            </div>

          </div>
          )} {/* end overview tab */}

        </div>
      </div>

      {/* Create workspace modal */}
      {showCreateWs && (
        <CreateWorkspaceModal
          onClose={() => setShowCreateWs(false)}
          onCreate={(name) => { showToast(`Workspace "${name}" created`); setShowCreateWs(false); }}
        />
      )}

      {/* Review modal */}
      {reviewItem && (
        <ReviewModal
          item={reviewItem}
          onClose={() => setReviewItem(null)}
          onDone={(decision) => {
            const msg = decision === 'approved' ? 'Approved — author will be notified' : decision === 'rejected' ? 'Rejected — author will be notified' : 'Changes requested — author will be notified';
            showToast(msg);
            dismiss(reviewItem.id);
            setReviewItem(null);
          }}
        />
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: '10px 20px',
  textAlign: 'left',
  fontSize: 12,
  fontWeight: 500,
  color: '#888780',
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  borderBottom: '1px solid #D3D1C7',
  background: '#F8F7F4',
};
