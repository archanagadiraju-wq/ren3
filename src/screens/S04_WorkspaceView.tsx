import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import {
  WORKSPACES, WORKSPACE_MEMBERS, WORKSPACE_FILES, INTELLIGENCE,
  type WorkspaceMember, type WorkspaceFile,
} from '../data/mock';
import S05_SourcePicker from './S05_SourcePicker';
import ConfidenceScore, { type ScoringContext, type ScoringPhase } from '../components/ConfidenceScore';

// ─── Mock scoring contexts (simulate sync-partial → async-final delivery) ──

// Values chosen so formula computes to ~0.91
// Active weights = 0.95 (consistency_check excluded = null)
// Raw weighted sum = 0.252+0.200+0.1125+0.132+0.099+0.072 = 0.8675
// Composite = 0.8675 / 0.95 = 0.9132 ≈ 91%
const SCORING_PARTIAL: ScoringContext = {
  schema_version: '1.0', partial: true,
  composite: 0.94, band: 'high',
  signals: {
    semantic_similarity: 0.84, retrieval_rank: 0.80, source_coverage: 0.75,
    freshness: 0.88, token_log_prob: 0.66,
    answer_grounding: null,   // ← async, not yet complete
    consistency_check: null,  // ← not triggered
  },
  weights: {
    semantic_similarity: 0.30, retrieval_rank: 0.25, source_coverage: 0.15,
    freshness: 0.15, token_log_prob: 0.15, answer_grounding: 0.10, consistency_check: 0.05,
  },
  flags: [],
  penalties: [],
  latency_ms: { sync: 7, async: null },
  logprobs_available: true,
};

const SCORING_FINAL: ScoringContext = {
  schema_version: '1.0', partial: false,
  composite: 0.91, band: 'high',
  signals: {
    semantic_similarity: 0.84, retrieval_rank: 0.80, source_coverage: 0.75,
    freshness: 0.88, token_log_prob: 0.66,
    answer_grounding: 0.72,   // ← NLI grounding complete
    consistency_check: null,  // ← not triggered (grounding ≥ 0.65)
  },
  weights: {
    semantic_similarity: 0.30, retrieval_rank: 0.25, source_coverage: 0.15,
    freshness: 0.15, token_log_prob: 0.15, answer_grounding: 0.10, consistency_check: 0.05,
  },
  flags: [],
  penalties: [],
  latency_ms: { sync: 7, async: 289 },
  logprobs_available: true,
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatBytes(b: number) {
  if (b >= 1048576) return (b / 1048576).toFixed(1) + ' MB';
  if (b >= 1024) return (b / 1024).toFixed(0) + ' KB';
  return b + ' B';
}

const FILE_ICONS: Record<string, string> = {
  docx: '📄', xlsx: '📊', pptx: '📑', pdf: '📕', md: '📝',
  figma: '🎨', txt: '📃', csv: '📋',
};
function fileIcon(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  return FILE_ICONS[ext] || '📄';
}

const SOURCE_ICONS: Record<string, string> = {
  sharepoint: '🟦', gdrive: '🟡', nfs: '🖥', slack: '💬',
};

// ─── Perm label ───────────────────────────────────────────────────────────────

const PERM_LABELS: { key: keyof WorkspaceMember['permissions']; label: string }[] = [
  { key: 'canAddMembers',        label: 'Can add members' },
  { key: 'canAddFiles',          label: 'Can add files' },
  { key: 'canReviewPrompts',     label: 'Can review prompts' },
  { key: 'canCreateAutomations', label: 'Can create automations' },
];

// ─── Edit Member Modal ────────────────────────────────────────────────────────

function EditMemberModal({
  member, onSave, onClose,
}: {
  member: WorkspaceMember;
  onSave: (updated: WorkspaceMember) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({ ...member, permissions: { ...member.permissions } });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">Edit member</span>
          <button className="btn btn-ghost" style={{ height: 28, padding: '0 10px' }} onClick={onClose}>✕</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
          <div className="form-group">
            <label className="form-label">Name</label>
            <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Department</label>
            <input className="form-input" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-input form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as 'admin' | 'member' }))}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: '#444441', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Permissions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {PERM_LABELS.map(({ key, label }) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.permissions[key]}
                  onChange={e => setForm(f => ({ ...f, permissions: { ...f.permissions, [key]: e.target.checked } }))}
                  style={{ accentColor: '#7C3AED', width: 16, height: 16 }}
                />
                <span style={{ fontSize: 14, color: '#444441' }}>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => { onSave(form); onClose(); }}>Save changes</button>
        </div>
      </div>
    </div>
  );
}

// ─── Invite Member Modal ──────────────────────────────────────────────────────

function InviteMemberModal({ onClose, onInvite }: { onClose: () => void; onInvite: (email: string) => void }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'member' | 'admin'>('member');
  const [perms, setPerms] = useState({ canAddMembers: false, canAddFiles: false, canReviewPrompts: false, canCreateAutomations: false });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">Invite to workspace</span>
          <button className="btn btn-ghost" style={{ height: 28, padding: '0 10px' }} onClick={onClose}>✕</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Email address</label>
            <input className="form-input" placeholder="name@contoso.com" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-input form-select" value={role} onChange={e => setRole(e.target.value as 'member' | 'admin')}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: '#444441', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Permissions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {PERM_LABELS.map(({ key, label }) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={perms[key]}
                  onChange={e => setPerms(p => ({ ...p, [key]: e.target.checked }))}
                  style={{ accentColor: '#7C3AED', width: 16, height: 16 }}
                />
                <span style={{ fontSize: 14, color: '#444441' }}>{label}</span>
              </label>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            disabled={!email.includes('@')}
            onClick={() => { onInvite(email); onClose(); }}
          >
            Send invite
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Remove Member Confirm ────────────────────────────────────────────────────

function RemoveConfirm({ name, onConfirm, onClose }: { name: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 400 }} onClick={e => e.stopPropagation()}>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 17, fontWeight: 500, color: '#1A1A1A', marginBottom: 8 }}>Remove member</div>
          <div style={{ fontSize: 14, color: '#444441', lineHeight: 1.6 }}>
            Remove <strong>{name}</strong> from this workspace? They will lose access to all workspace data and indexed files immediately. This does not affect their access to the original data sources.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" onClick={() => { onConfirm(); onClose(); }}>Remove member</button>
        </div>
      </div>
    </div>
  );
}

// ─── Members section ──────────────────────────────────────────────────────────

function MembersSection({ showToast }: { showToast: (m: string) => void }) {
  const [members, setMembers] = useState<WorkspaceMember[]>(WORKSPACE_MEMBERS);
  const [editTarget, setEditTarget] = useState<WorkspaceMember | null>(null);
  const [removeTarget, setRemoveTarget] = useState<WorkspaceMember | null>(null);
  const [showInvite, setShowInvite] = useState(false);

  const handleSave = (updated: WorkspaceMember) => {
    setMembers(ms => ms.map(m => m.id === updated.id ? updated : m));
    showToast('Member updated');
  };

  const handleRemove = (id: string) => {
    setMembers(ms => ms.filter(m => m.id !== id));
    showToast('Member removed from workspace');
  };

  const handleInvite = (email: string) => {
    showToast(`Invite sent to ${email}`);
  };

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#1A1A1A' }}>
          {members.length} member{members.length !== 1 ? 's' : ''}
        </span>
        <button className="btn btn-primary" style={{ height: 30, padding: '0 12px', fontSize: 12 }} onClick={() => setShowInvite(true)}>
          + Invite
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {members.map(m => (
          <div
            key={m.id}
            style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px',
              borderRadius: 8, transition: 'background 150ms ease',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#F8F7F4'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
          >
            {/* Avatar */}
            <div style={{
              width: 30, height: 30, borderRadius: '50%', background: '#EDE9FE', color: '#7C3AED',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 600, flexShrink: 0,
            }}>{m.initials}</div>

            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#1A1A1A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {m.name}
              </div>
              <div style={{ fontSize: 11, color: '#888780' }}>{m.department}</div>
            </div>

            {/* Role badge */}
            <span style={{
              fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 999, flexShrink: 0,
              background: m.role === 'admin' ? '#EDE9FE' : '#F8F7F4',
              color: m.role === 'admin' ? '#7C3AED' : '#888780',
              border: m.role === 'admin' ? 'none' : '1px solid #D3D1C7',
            }}>
              {m.role === 'admin' ? 'Admin' : 'Member'}
            </span>

            {/* Edit / Remove */}
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                onClick={() => setEditTarget(m)}
                title="Edit"
                style={{ width: 26, height: 26, border: '1px solid #D3D1C7', borderRadius: 6, background: 'transparent', cursor: 'pointer', fontSize: 12, color: '#888780', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#7C3AED'; (e.currentTarget as HTMLButtonElement).style.color = '#7C3AED'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#D3D1C7'; (e.currentTarget as HTMLButtonElement).style.color = '#888780'; }}
              >✎</button>
              <button
                onClick={() => setRemoveTarget(m)}
                title="Remove"
                style={{ width: 26, height: 26, border: '1px solid #D3D1C7', borderRadius: 6, background: 'transparent', cursor: 'pointer', fontSize: 12, color: '#888780', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#B91C1C'; (e.currentTarget as HTMLButtonElement).style.color = '#B91C1C'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#D3D1C7'; (e.currentTarget as HTMLButtonElement).style.color = '#888780'; }}
              >✕</button>
            </div>
          </div>
        ))}
      </div>

      {editTarget && <EditMemberModal member={editTarget} onSave={handleSave} onClose={() => setEditTarget(null)} />}
      {removeTarget && <RemoveConfirm name={removeTarget.name} onConfirm={() => handleRemove(removeTarget!.id)} onClose={() => setRemoveTarget(null)} />}
      {showInvite && <InviteMemberModal onClose={() => setShowInvite(false)} onInvite={handleInvite} />}
    </div>
  );
}

// ─── File Viewer Pane ─────────────────────────────────────────────────────────

function FileViewerPane({ file, onClose, showToast }: { file: WorkspaceFile; onClose: () => void; showToast: (m: string) => void }) {
  const [tags, setTags] = useState(file.metadata.tags.join(', '));
  const [description, setDescription] = useState(file.metadata.description);
  const [editing, setEditing] = useState(false);

  return (
    <div style={{
      position: 'fixed', right: 0, top: 52, bottom: 48, width: 400,
      background: '#fff', borderLeft: '1px solid #D3D1C7', zIndex: 40,
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #D3D1C7', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 22 }}>{fileIcon(file.name)}</span>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#1A1A1A', lineHeight: 1.3 }}>{file.name}</div>
              <div style={{ fontSize: 11, color: '#888780', marginTop: 2 }}>{formatBytes(file.sizeBytes)} · Indexed {file.indexedAt}</div>
            </div>
          </div>
          <button className="btn btn-ghost" style={{ height: 28, padding: '0 10px', flexShrink: 0 }} onClick={onClose}>✕</button>
        </div>
      </div>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflow: 'auto', padding: '16px 20px' }}>

        {/* Mock file preview */}
        <div style={{ background: '#F8F7F4', border: '1px solid #D3D1C7', borderRadius: 8, padding: 16, marginBottom: 20, minHeight: 120 }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 10 }}>Preview</div>
          <div style={{ fontSize: 13, color: '#444441', lineHeight: 1.6 }}>
            {file.metadata.contentType === 'Excel Spreadsheet' ? (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: '#EDE9FE' }}>
                    {['Objective', 'Key Result', 'Progress', 'Owner'].map(h => (
                      <th key={h} style={{ padding: '5px 8px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#7C3AED', borderBottom: '1px solid #D3D1C7' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[['AI Platform Launch','User onboarding < 10m','82%','Jordan'], ['Enterprise Growth','5 new logos Q1','60%','Sam']].map((row, i) => (
                    <tr key={i}>
                      {row.map((c, j) => <td key={j} style={{ padding: '5px 8px', fontSize: 11, color: '#444441', borderBottom: '1px solid #D3D1C7' }}>{c}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: '#444441', lineHeight: 1.7 }}>
                <p style={{ fontWeight: 600, marginBottom: 6 }}>{file.name.replace(/\.[^.]+$/, '')}</p>
                <p style={{ color: '#888780' }}>{file.metadata.description}</p>
                <p style={{ marginTop: 8, color: '#888780' }}>…{file.metadata.chunkCount} indexed chunks available for AI inference.</p>
              </div>
            )}
          </div>
        </div>

        {/* Source info */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>Source</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', background: '#F8F7F4', borderRadius: 8, border: '1px solid #D3D1C7' }}>
            <span style={{ fontSize: 16 }}>{SOURCE_ICONS[file.sourceType]}</span>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#1A1A1A' }}>{file.sourceName}</div>
              <div style={{ fontSize: 11, color: '#888780', fontFamily: 'var(--font-mono)', marginTop: 1 }}>{file.sourcePath}</div>
            </div>
          </div>
        </div>

        {/* Member ACL */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>
            Access ({file.memberAccess.length} members from source ACL)
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {file.memberAccess.map(name => {
              const m = WORKSPACE_MEMBERS.find(wm => wm.name === name);
              return (
                <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999, background: '#F8F7F4', border: '1px solid #D3D1C7' }}>
                  {m && (
                    <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#EDE9FE', color: '#7C3AED', fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {m.initials}
                    </div>
                  )}
                  <span style={{ fontSize: 12, color: '#444441' }}>{name}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Metadata — editable */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 500, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Metadata</div>
            <button
              style={{ fontSize: 11, color: '#7C3AED', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontWeight: 500 }}
              onClick={() => setEditing(e => !e)}
            >{editing ? 'Done' : 'Edit'}</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { label: 'Content type', value: file.metadata.contentType, editable: false },
              { label: 'Language',    value: file.metadata.language,    editable: false },
              { label: 'Chunks',      value: String(file.metadata.chunkCount), editable: false },
              { label: 'Last modified in source', value: file.metadata.lastModifiedSource, editable: false },
            ].map(row => (
              <div key={row.label} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span style={{ fontSize: 12, color: '#888780', width: 130, flexShrink: 0, paddingTop: 1 }}>{row.label}</span>
                <span style={{ fontSize: 12, color: '#444441' }}>{row.value}</span>
              </div>
            ))}

            {/* Editable: description */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12, color: '#888780' }}>Description</span>
              {editing ? (
                <textarea
                  className="form-input form-textarea"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  style={{ fontSize: 12, minHeight: 72 }}
                />
              ) : (
                <span style={{ fontSize: 12, color: '#444441', lineHeight: 1.5 }}>{description}</span>
              )}
            </div>

            {/* Editable: tags */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 12, color: '#888780' }}>Tags <span style={{ color: '#D3D1C7' }}>(comma separated)</span></span>
              {editing ? (
                <input className="form-input" style={{ fontSize: 12, height: 36 }} value={tags} onChange={e => setTags(e.target.value)} />
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {tags.split(',').map(t => t.trim()).filter(Boolean).map(t => (
                    <span key={t} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 999, background: '#EDE9FE', color: '#7C3AED' }}>{t}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer actions */}
      <div style={{ padding: '12px 20px', borderTop: '1px solid #D3D1C7', display: 'flex', gap: 8, flexShrink: 0, background: '#fff' }}>
        {editing && (
          <button className="btn btn-primary" style={{ height: 32, padding: '0 14px', fontSize: 12 }}
            onClick={() => { setEditing(false); showToast('Metadata saved'); }}>
            Save metadata
          </button>
        )}
        <button className="btn btn-ghost" style={{ height: 32, padding: '0 12px', fontSize: 12 }}
          onClick={() => showToast('File removed from workspace')}>
          Remove file
        </button>
      </div>
    </div>
  );
}

// ─── Knowledge section ────────────────────────────────────────────────────────

type KTreeNode =
  | { kind: 'source'; sourceType: string; sourceName: string; files: WorkspaceFile[] }
  | { kind: 'file'; file: WorkspaceFile };

function KnowledgeSection({
  showToast, onViewFile,
}: {
  showToast: (m: string) => void;
  onViewFile: (f: WorkspaceFile) => void;
}) {
  const [openSources, setOpenSources] = useState<Record<string, boolean>>({ sharepoint: true });
  const [showSourcePicker, setShowSourcePicker] = useState(false);

  // Group files by source
  const bySource: Record<string, WorkspaceFile[]> = {};
  for (const f of WORKSPACE_FILES) {
    if (!bySource[f.sourceType]) bySource[f.sourceType] = [];
    bySource[f.sourceType].push(f);
  }

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#1A1A1A' }}>
          {WORKSPACE_FILES.length} files indexed
        </span>
        <button className="btn btn-ghost" style={{ height: 28, padding: '0 10px', fontSize: 12 }}
          onClick={() => setShowSourcePicker(true)}>
          + Add files
        </button>
      </div>

      {/* Authorize new datasource */}
      <button
        style={{
          display: 'flex', alignItems: 'center', gap: 6, width: '100%', marginBottom: 14,
          padding: '8px 10px', border: '1px dashed #D3D1C7', borderRadius: 8,
          background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-sans)',
          fontSize: 12, color: '#7C3AED', fontWeight: 500, transition: 'all 150ms ease',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#7C3AED'; (e.currentTarget as HTMLButtonElement).style.background = '#EDE9FE'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#D3D1C7'; (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
        onClick={() => showToast('Authorize new data source — OAuth flow would open')}
      >
        <span>🔗</span> Authorize new data source
      </button>

      {/* Source → file tree */}
      {Object.entries(bySource).map(([sourceType, files]) => {
        const open = openSources[sourceType] ?? false;
        const sourceName = files[0].sourceName;

        // Group files by their sourcePath (folder grouping)
        const byFolder: Record<string, WorkspaceFile[]> = {};
        for (const f of files) {
          if (!byFolder[f.sourcePath]) byFolder[f.sourcePath] = [];
          byFolder[f.sourcePath].push(f);
        }

        return (
          <div key={sourceType} style={{ marginBottom: 6 }}>
            {/* Source row */}
            <div
              style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '8px 8px',
                borderRadius: 8, cursor: 'pointer', transition: 'background 150ms ease',
              }}
              onClick={() => setOpenSources(s => ({ ...s, [sourceType]: !open }))}
              onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#F8F7F4'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
            >
              <span style={{ fontSize: 10, color: '#888780', width: 12 }}>{open ? '▼' : '▶'}</span>
              <span style={{ fontSize: 15 }}>{SOURCE_ICONS[sourceType]}</span>
              <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: '#1A1A1A' }}>{sourceName}</span>
              <span style={{ fontSize: 11, color: '#888780' }}>{files.length} files</span>
            </div>

            {/* Folders + files */}
            {open && Object.entries(byFolder).map(([folderPath, folderFiles]) => (
              <div key={folderPath} style={{ marginLeft: 20 }}>
                {/* Folder row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 8px', marginBottom: 2 }}>
                  <span style={{ fontSize: 13 }}>📁</span>
                  <span style={{ fontSize: 11, color: '#888780', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{folderPath}</span>
                </div>

                {/* Files */}
                {folderFiles.map(f => (
                  <div
                    key={f.id}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 8,
                      padding: '7px 8px 7px 24px', borderRadius: 6, cursor: 'pointer',
                      transition: 'background 150ms ease',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#F8F7F4'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
                    onClick={() => onViewFile(f)}
                  >
                    <span style={{ fontSize: 13, flexShrink: 0 }}>{fileIcon(f.name)}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: '#1A1A1A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</div>
                      <div style={{ fontSize: 10, color: '#888780' }}>{formatBytes(f.sizeBytes)} · {f.memberAccess.length} with access</div>
                    </div>
                    {/* ACL avatars */}
                    <div style={{ display: 'flex', flexShrink: 0 }}>
                      {f.memberAccess.slice(0, 3).map((name, idx) => {
                        const m = WORKSPACE_MEMBERS.find(wm => wm.name === name);
                        return (
                          <div key={name} title={name} style={{
                            width: 18, height: 18, borderRadius: '50%', background: '#EDE9FE', color: '#7C3AED',
                            fontSize: 8, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            border: '1.5px solid #fff', marginLeft: idx === 0 ? 0 : -5, zIndex: 3 - idx, position: 'relative',
                          }}>{m?.initials ?? name.slice(0, 2).toUpperCase()}</div>
                        );
                      })}
                      {f.memberAccess.length > 3 && (
                        <div style={{
                          width: 18, height: 18, borderRadius: '50%', background: '#F8F7F4', color: '#888780',
                          fontSize: 8, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          border: '1.5px solid #fff', marginLeft: -5,
                        }}>+{f.memberAccess.length - 3}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        );
      })}

      {showSourcePicker && (
        <S05_SourcePicker
          onClose={() => setShowSourcePicker(false)}
          onComplete={(ids) => { setShowSourcePicker(false); showToast(`${ids.length} files added`); }}
        />
      )}
    </div>
  );
}

// ─── Intelligence section ─────────────────────────────────────────────────────

function IntelligenceSection({ workspaceId }: { workspaceId: string }) {
  const { setCurrentScreen } = useApp();
  const artifacts = INTELLIGENCE.filter(i => i.workspaceId === workspaceId);

  if (artifacts.length === 0) {
    return (
      <div style={{ padding: 20 }}>
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>🧠</div>
          <div style={{ fontSize: 12, color: '#888780', lineHeight: 1.5 }}>
            No artifacts yet. Save an AI response to create intelligence.
          </div>
        </div>
      </div>
    );
  }

  const SHARING_COLORS: Record<string, { bg: string; color: string }> = {
    restricted: { bg: '#FEE2E2', color: '#B91C1C' },
    team:       { bg: '#EDE9FE', color: '#7C3AED' },
    org:        { bg: '#D1FAE5', color: '#065F46' },
  };

  const TYPE_ICONS: Record<string, string> = { pdf: '📕', xlsx: '📊', docx: '📄', md: '📝', pptx: '📑', json: '{ }' };

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#1A1A1A' }}>{artifacts.length} artifacts</span>
        <button style={{ fontSize: 12, color: '#7C3AED', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)', fontWeight: 500 }}
          onClick={() => setCurrentScreen('library')}>
          View all in Library →
        </button>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {artifacts.map(art => {
          const sharing = SHARING_COLORS[art.sharing] || SHARING_COLORS.restricted;
          return (
            <div
              key={art.id}
              onClick={() => setCurrentScreen('artifact')}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, cursor: 'pointer', transition: 'background 150ms ease' }}
              onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#F8F7F4'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
            >
              <span style={{ fontSize: 14, flexShrink: 0 }}>{TYPE_ICONS[art.type] || '📄'}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: '#1A1A1A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{art.name}</div>
                <div style={{ fontSize: 10, color: '#888780' }}>{art.createdBy} · {art.createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</div>
              </div>
              <span style={{ fontSize: 10, fontWeight: 500, padding: '2px 7px', borderRadius: 999, background: sharing.bg, color: sharing.color, flexShrink: 0 }}>
                {art.sharing}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Conversation threads ─────────────────────────────────────────────────────

interface ConvThread {
  id: string;
  title: string;
  preview: string;
  date: string;
  status: 'draft' | 'complete' | 'in_review';
  model: string;
  outputSnippet?: string;
}

const MOCK_THREADS: ConvThread[] = [
  {
    id: 'th-1',
    title: 'Contract Renewal Analysis',
    preview: 'Which contracts are up for renewal in the next 90 days?',
    date: 'Yesterday',
    status: 'complete',
    model: 'Claude Sonnet 4.6',
    outputSnippet: '14 contracts expiring within 90 days. Priority renewals: Acme Corp (Jan 14), DataFlow Ltd (Jan 28). Recommended renewal window: 30 days prior to expiry per §6.1 policy.',
  },
  {
    id: 'th-2',
    title: 'Compliance Gap Report',
    preview: 'Identify gaps against ISO 27001 requirements in our current policies',
    date: '2 Jan',
    status: 'in_review',
    model: 'Claude Opus 4.6',
    outputSnippet: '7 gaps identified across 4 control domains. Critical: A.12.6 (patch management) and A.18.1 (regulatory compliance). Medium: A.9.4 (access control), A.11.1 (physical security).',
  },
  {
    id: 'th-3',
    title: 'Market Expansion Feasibility',
    preview: 'Assess feasibility of APAC market expansion for FY25',
    date: '28 Dec',
    status: 'complete',
    model: 'GPT-4o',
    outputSnippet: 'APAC expansion rated Medium feasibility. Key opportunity: Singapore (low regulatory friction, strong IP protection). Key risk: Australia (high labour costs, complex compliance landscape).',
  },
  {
    id: 'th-4',
    title: 'Supplier Performance Q2',
    preview: 'Review supplier performance metrics for Q2 2024',
    date: '15 Dec',
    status: 'complete',
    model: 'Claude Sonnet 4.6',
    outputSnippet: '9/12 suppliers met SLA targets in Q2. Bottom performers: GlobalData (68%), TechPartners (72%). Recommended: quarterly review meetings for sub-80% performers.',
  },
  {
    id: 'th-5',
    title: 'Budget Variance Analysis',
    preview: 'Compare actuals vs budget across all cost centres for H1',
    date: '8 Dec',
    status: 'complete',
    model: 'Claude Opus 4.6',
    outputSnippet: 'Total variance: +4.2% over budget. Overspend concentrated in IT Operations (+18%) and Facilities (+9%). HR and Marketing came in under budget.',
  },
];

function ThreadListPanel({
  threads, activeId, onSelect, onNew,
}: {
  threads: ConvThread[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
}) {
  const STATUS_COLOR: Record<string, { bg: string; color: string; label: string }> = {
    complete:  { bg: '#D1FAE5', color: '#065F46', label: 'Complete' },
    in_review: { bg: '#FEF3C7', color: '#92400E', label: 'In Review' },
    draft:     { bg: '#F3F4F6', color: '#374151', label: 'Draft' },
  };

  return (
    <div style={{ width: 220, minWidth: 220, borderRight: '1px solid #D3D1C7', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '12px 14px 10px', borderBottom: '1px solid #D3D1C7', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#1A1A1A' }}>Conversations</span>
          <span style={{ fontSize: 11, color: '#888780' }}>{threads.length + 1}</span>
        </div>
        <button
          onClick={onNew}
          style={{
            width: '100%', padding: '7px 10px', borderRadius: 8, border: '1.5px dashed #C4B5FD',
            background: activeId === null ? '#F5F3FF' : 'transparent', cursor: 'pointer',
            fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600,
            color: activeId === null ? '#7C3AED' : '#888780', display: 'flex', alignItems: 'center', gap: 6,
            transition: 'all 150ms ease',
          }}
          onMouseEnter={e => { if (activeId !== null) { (e.currentTarget as HTMLButtonElement).style.background = '#F5F3FF'; (e.currentTarget as HTMLButtonElement).style.borderColor = '#C4B5FD'; (e.currentTarget as HTMLButtonElement).style.color = '#7C3AED'; } }}
          onMouseLeave={e => { if (activeId !== null) { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.borderColor = '#C4B5FD'; (e.currentTarget as HTMLButtonElement).style.color = '#888780'; } }}
        >
          <span style={{ fontSize: 14 }}>✦</span>
          <span>New conversation</span>
          {activeId === null && <span style={{ marginLeft: 'auto', fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 999, background: '#7C3AED', color: '#fff' }}>Active</span>}
        </button>
      </div>

      {/* Thread list */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {threads.map(t => {
          const s = STATUS_COLOR[t.status];
          const isActive = activeId === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onSelect(t.id)}
              style={{
                display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px',
                background: isActive ? '#F5F3FF' : 'transparent', border: 'none',
                borderBottom: '1px solid #F3F4F6', cursor: 'pointer', fontFamily: 'var(--font-sans)',
                borderLeft: isActive ? '3px solid #7C3AED' : '3px solid transparent',
                transition: 'all 120ms ease',
              }}
              onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = '#FAFAF9'; }}
              onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
            >
              <div style={{ fontSize: 12, fontWeight: 500, color: isActive ? '#5B21B6' : '#1A1A1A', marginBottom: 3, lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {t.title}
              </div>
              <div style={{ fontSize: 11, color: '#888780', marginBottom: 5, lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {t.preview}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                <span style={{ fontSize: 9, fontWeight: 500, padding: '2px 6px', borderRadius: 999, background: s.bg, color: s.color }}>
                  {s.label}
                </span>
                <span style={{ fontSize: 10, color: '#B8B5AE' }}>{t.date}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Conversation Flow ────────────────────────────────────────────────────────

type FlowStage = 'idle' | 'plan_loading' | 'plan_ready' | 'executing' | 'output_ready';

const FLOW_FILES = [
  { id: 'ff1', name: 'vendor_agreement.docx', icon: '📄', path: 'SharePoint / Contracts / 2024', source: 'sharepoint' },
  { id: 'ff2', name: 'Q3_Operations_Review.xlsx', icon: '📊', path: 'SharePoint / Reports / Q3', source: 'sharepoint' },
  { id: 'ff3', name: 'compliance_policy_2024.pdf', icon: '📕', path: 'SharePoint / Policies', source: 'sharepoint' },
  { id: 'ff4', name: 'Market_Analysis_2024.pptx', icon: '📑', path: 'GDrive / Shared / Strategy', source: 'gdrive' },
];

const PLAN_STEPS = [
  'Extract vendor contract terms and expiry dates from indexed documents',
  'Pull Q3 performance and SLA metrics from operations spreadsheets',
  'Cross-reference findings against compliance policy requirements',
  'Identify risk categories and compute weighted risk scores',
  'Draft executive summary with prioritised recommended actions',
];

const COT_STEPS = [
  { text: 'Searching indexed knowledge for vendor contracts…', tool: 'knowledge_search' },
  { text: 'Extracting key terms from vendor_agreement.docx…', tool: 'document_reader' },
  { text: 'Reading Q3 performance data from Q3_Operations_Review.xlsx…', tool: 'spreadsheet_reader' },
  { text: 'Cross-referencing compliance_policy_2024.pdf for risk criteria…', tool: 'document_reader' },
  { text: 'Computing risk scores across 7 vendor categories…', tool: 'data_analyser' },
  { text: 'Drafting executive summary with risk findings…', tool: 'content_writer' },
  { text: 'Calculating output confidence score…', tool: 'confidence_scorer' },
];

const OUTPUT_CONTENT = `## Q3 2024 Vendor Risk Assessment

**Overall Risk Level: Medium** · Score 67 / 100

---

**Contract Compliance — Low Risk** (82/100)
All 12 active vendors have current signed agreements. Three contracts expire within 90 days and require renewal:
Acme Corp (Jan 14)  ·  DataFlow Ltd (Jan 28)  ·  Nexus Systems (Feb 02)

**Performance Metrics — Medium Risk** (61/100)
9 / 12 vendors met Q3 SLA targets. CloudBase Inc missed 3 consecutive monthly targets, triggering penalty clauses under §4.2 of the master agreement.

**Data Handling — High Risk** (44/100)
TechPartners Ltd and GlobalData Inc have not submitted updated data processing agreements required under the Oct 2024 compliance policy revision.

---

**Recommended Actions**
1. Initiate renewal process for 3 expiring contracts within 7 days
2. Issue formal SLA breach notice to CloudBase Inc (§4.2)
3. Request DPA submissions from TechPartners and GlobalData within 14 days`;

const OUTPUT_CITATIONS = [
  'vendor_agreement.docx §4.2 — SLA penalty clause',
  'Q3_Operations_Review.xlsx — SLA tracker tab, rows 14–26',
  'compliance_policy_2024.pdf §8 — DPA submission requirements',
];

const FLOW_STAGES_META = [
  {
    n: 1, label: 'Intention', shortLabel: 'Intent',
    stage: 'idle' as FlowStage,
    icon: '💬',
    desc: 'Tell the AI what you want to achieve in plain language.',
    hint: 'Type your goal in the input below — be specific about the output you need.',
    example: '"Generate a vendor risk assessment for Q3 contracts"',
  },
  {
    n: 2, label: 'Planning', shortLabel: 'Plan',
    stage: 'plan_loading' as FlowStage,
    icon: '🧠',
    desc: 'The AI analyses your request and builds a step-by-step execution plan.',
    hint: 'The AI is scanning your knowledge base and mapping the best sequence of tools.',
    example: 'Extracting entities, identifying relevant indexed files, scoping the task',
  },
  {
    n: 3, label: 'Review & Enrich', shortLabel: 'Review',
    stage: 'plan_ready' as FlowStage,
    icon: '📋',
    desc: 'Review the AI\'s plan, add or remove files from context, and connect additional data sources.',
    hint: 'Toggle files in and out of the context window. Add more files by dragging them in.',
    example: 'Click "Run plan" once context looks right, or connect Salesforce to pull live data',
  },
  {
    n: 4, label: 'Execute', shortLabel: 'Run',
    stage: 'executing' as FlowStage,
    icon: '⚙️',
    desc: 'The AI runs each step in sequence — watch the chain of thought as tools are invoked.',
    hint: 'Each reasoning step shows the tool used and its input. This is the full audit trail.',
    example: 'knowledge_search → document_reader → data_analyser → content_writer',
  },
  {
    n: 5, label: 'Output', shortLabel: 'Output',
    stage: 'output_ready' as FlowStage,
    icon: '✦',
    desc: 'Inspect the AI-generated output with a confidence score and source citations.',
    hint: 'A confidence score ≥ 75% means the AI is highly certain. Citations link back to source sections.',
    example: 'Score 91% — sourced from 3 indexed documents with paragraph-level citations',
  },
  {
    n: 6, label: 'Share & Act', shortLabel: 'Share',
    stage: 'output_ready' as FlowStage,
    icon: '📤',
    desc: 'Send the output for human review, download it as a file, or turn this flow into a repeatable automation.',
    hint: 'Send for review adds an action item to the reviewer\'s dashboard. Create automation opens the workflow builder.',
    example: 'Send for review → Download → Create automation → Save artifact',
  },
];

// ─── LLM models ──────────────────────────────────────────────────────────────

interface LLMModel {
  id: string; name: string; provider: string; providerIcon: string;
  tier: string; contextK: number; speed: 'fastest' | 'fast' | 'balanced' | 'thorough';
  strengths: string[]; recommended?: string;
}

const LLM_MODELS: LLMModel[] = [
  { id: 'claude-opus-4-6',    name: 'Claude Opus 4.6',    provider: 'Anthropic', providerIcon: '✦',  tier: 'flagship',    contextK: 200, speed: 'thorough',  strengths: ['Multi-doc reasoning', 'Risk analysis', 'Structured output', 'Long context'] },
  { id: 'claude-sonnet-4-6',  name: 'Claude Sonnet 4.6',  provider: 'Anthropic', providerIcon: '✦',  tier: 'balanced',    contextK: 200, speed: 'fast',      strengths: ['General analysis', 'Code', 'Summarisation', 'Fast iteration'] },
  { id: 'claude-haiku-4-5',   name: 'Claude Haiku 4.5',   provider: 'Anthropic', providerIcon: '✦',  tier: 'lightweight', contextK: 200, speed: 'fastest',   strengths: ['Quick Q&A', 'Extraction', 'Classification', 'High volume'] },
  { id: 'gpt-4o',             name: 'GPT-4o',             provider: 'OpenAI',    providerIcon: '⬡',  tier: 'flagship',    contextK: 128, speed: 'fast',      strengths: ['Vision', 'Coding', 'General tasks'] },
  { id: 'gemini-1.5-pro',     name: 'Gemini 1.5 Pro',     provider: 'Google',    providerIcon: '◈',  tier: 'flagship',    contextK: 1000, speed: 'balanced', strengths: ['Massive context', 'Multimodal', 'Long documents'] },
  { id: 'mistral-large',      name: 'Mistral Large',      provider: 'Mistral',   providerIcon: '❋',  tier: 'balanced',    contextK: 128, speed: 'fast',      strengths: ['European data', 'Multilingual', 'On-prem option'] },
  { id: 'llama-3.1-70b',      name: 'Llama 3.1 70B',      provider: 'On-prem',   providerIcon: '🖥',  tier: 'open',        contextK: 128, speed: 'balanced',  strengths: ['Air-gapped', 'Privacy-first', 'No data egress'] },
];

// Recommendation for vendor risk assessment task
const PLAN_MODEL_RECOMMENDATION = {
  modelId: 'claude-opus-4-6',
  reason: 'This task involves cross-referencing multiple long documents, applying compliance criteria, and producing a structured risk report — exactly where Opus excels.',
  alternatives: [
    { modelId: 'claude-sonnet-4-6', tradeoff: '2× faster, slightly less thorough on edge-case cross-references' },
    { modelId: 'llama-3.1-70b',     tradeoff: 'Fully on-prem if data cannot leave your network' },
  ],
};

// ─── FlowStepper ──────────────────────────────────────────────────────────────

function FlowStepper({ stage, onReset }: { stage: FlowStage; onReset: () => void }) {
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);

  const STAGE_TO_STEP: Record<FlowStage, number> = {
    idle: 1, plan_loading: 2, plan_ready: 3, executing: 4, output_ready: 5,
  };
  const currentStep = STAGE_TO_STEP[stage];

  return (
    <div style={{
      padding: '10px 24px', borderBottom: '1px solid #D3D1C7', background: '#fff',
      display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexShrink: 0,
      boxShadow: '0 2px 8px rgba(0,0,0,0.06)', position: 'relative', zIndex: 10,
    }}>
      {/* Step track */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0, flex: 1 }}>
        {FLOW_STAGES_META.map((step, idx) => {
          const done    = step.n < currentStep;
          const active  = step.n === currentStep || (step.n === 6 && currentStep === 5);
          const hovered = hoveredStep === step.n;

          return (
            <React.Fragment key={step.n}>
              {/* Step node */}
              <div
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', cursor: 'default' }}
                onMouseEnter={() => setHoveredStep(step.n)}
                onMouseLeave={() => setHoveredStep(null)}
              >
                {/* Circle */}
                <div style={{
                  width: 30, height: 30, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: done ? 13 : 12, fontWeight: 700, flexShrink: 0,
                  background: done ? '#7C3AED' : active ? '#7C3AED' : '#F8F7F4',
                  color: (done || active) ? '#fff' : '#B8B5AE',
                  border: `2px solid ${(done || active) ? '#7C3AED' : '#E8E6E0'}`,
                  boxShadow: active ? '0 0 0 4px rgba(124,58,237,0.12)' : 'none',
                  transition: 'all 300ms ease',
                  zIndex: 2, position: 'relative',
                }}>
                  {done ? '✓' : step.n}
                </div>

                {/* Label */}
                <div style={{
                  fontSize: 10, marginTop: 4, whiteSpace: 'nowrap', fontWeight: active ? 600 : 400,
                  color: done ? '#7C3AED' : active ? '#7C3AED' : '#B8B5AE',
                  transition: 'color 300ms ease',
                }}>{step.shortLabel}</div>

                {/* Tooltip card */}
                {hovered && (
                  <div style={{
                    position: 'absolute', top: 'calc(100% + 10px)', left: '50%', transform: 'translateX(-50%)',
                    zIndex: 200, width: 240, pointerEvents: 'none',
                  }}>
                    {/* Arrow */}
                    <div style={{
                      width: 10, height: 10, background: '#1A1A1A',
                      transform: 'rotate(45deg)', margin: '0 auto -5px', borderRadius: '1px 0 0 0',
                    }} />
                    <div style={{
                      background: '#1A1A1A', borderRadius: 10, padding: '12px 14px',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                    }}>
                      {/* Status pill */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                        <span style={{
                          fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
                          background: done ? '#7C3AED' : active ? '#D946EF' : '#3F3F46',
                          color: '#fff',
                        }}>
                          {done ? '✓ Complete' : active ? '● In progress' : '○ Upcoming'}
                        </span>
                        <span style={{ fontSize: 11, color: '#71717A' }}>Step {step.n} of 6</span>
                      </div>

                      {/* Title */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <span style={{ fontSize: 15 }}>{step.icon}</span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>{step.label}</span>
                      </div>

                      {/* Description */}
                      <div style={{ fontSize: 12, color: '#A1A1AA', lineHeight: 1.55, marginBottom: 8 }}>
                        {step.desc}
                      </div>

                      {/* Hint */}
                      <div style={{
                        padding: '8px 10px', background: 'rgba(255,255,255,0.06)', borderRadius: 6,
                        borderLeft: `2px solid ${done ? '#7C3AED' : active ? '#D946EF' : '#3F3F46'}`,
                      }}>
                        <div style={{ fontSize: 10, fontWeight: 600, color: active ? '#D946EF' : '#71717A', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          {active ? 'Now' : done ? 'Was' : 'Later'}
                        </div>
                        <div style={{ fontSize: 11, color: '#D4D4D8', lineHeight: 1.45 }}>{step.hint}</div>
                      </div>

                      {/* Example */}
                      <div style={{ marginTop: 8, fontSize: 10, color: '#52525B', fontStyle: 'italic', lineHeight: 1.4 }}>
                        e.g. {step.example}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Connector line */}
              {idx < 5 && (
                <div style={{
                  flex: 1, height: 2, marginTop: 14, minWidth: 16,
                  background: step.n < currentStep ? '#7C3AED' : '#E8E6E0',
                  transition: 'background 400ms ease',
                  position: 'relative',
                }}>
                  {/* Animated flow dot on active edge */}
                  {step.n === currentStep - 1 && (
                    <div style={{
                      position: 'absolute', top: -3, left: '40%',
                      width: 8, height: 8, borderRadius: '50%', background: '#7C3AED',
                      animation: 'pulse 1.4s ease-in-out infinite',
                    }} />
                  )}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Right: new conversation */}
      {stage === 'output_ready' && (
        <button className="btn btn-ghost" style={{ fontSize: 12, height: 28, marginLeft: 16, flexShrink: 0, marginTop: 1 }} onClick={onReset}>
          + New
        </button>
      )}
    </div>
  );
}

// ─── Prompt Assistant ─────────────────────────────────────────────────────────

function PromptAssistant({ onInsert, onClose }: { onInsert: (prompt: string) => void; onClose: () => void }) {
  const [role, setRole] = useState('');
  const [context, setContext] = useState('');
  const [task, setTask] = useState('');
  const [outputFormat, setOutputFormat] = useState('structured report');
  const [tone, setTone] = useState('professional');
  const [length, setLength] = useState('comprehensive');
  const [constraints, setConstraints] = useState('');

  const build = () => {
    const parts: string[] = [];
    if (role.trim())        parts.push(`You are ${role.trim()}.`);
    if (context.trim())     parts.push(`Context: ${context.trim()}.`);
    if (task.trim())        parts.push(`Task: ${task.trim()}.`);
    parts.push(`Output format: ${outputFormat}.`);
    parts.push(`Tone: ${tone}.`);
    parts.push(`Length: ${length}.`);
    if (constraints.trim()) parts.push(`Constraints: ${constraints.trim()}.`);
    onInsert(parts.join(' '));
    onClose();
  };

  return (
    <div style={{
      position: 'absolute', bottom: 'calc(100% + 8px)', right: 0,
      width: 380, background: '#fff', border: '1px solid #C4B5FD', borderRadius: 12,
      boxShadow: '0 8px 32px rgba(124,58,237,0.15)', zIndex: 100, overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{ padding: '12px 16px', background: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>✦ Prompt Assistant</div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 1 }}>Build a structured prompt using best practices</div>
        </div>
        <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 6, color: '#fff', width: 26, height: 26, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
      </div>

      <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Role */}
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: '#5B21B6', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 4 }}>
            Role <span style={{ color: '#B8B5AE', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>— who should the AI act as?</span>
          </label>
          <input
            style={{ width: '100%', padding: '7px 10px', borderRadius: 7, border: '1px solid #DDD6FE', fontSize: 13, color: '#1A1A1A', outline: 'none', fontFamily: 'var(--font-sans)', boxSizing: 'border-box' }}
            placeholder='e.g. "a senior risk analyst at a financial firm"'
            value={role} onChange={e => setRole(e.target.value)}
          />
        </div>

        {/* Context */}
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: '#5B21B6', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 4 }}>
            Context <span style={{ color: '#B8B5AE', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>— background the AI needs</span>
          </label>
          <textarea
            style={{ width: '100%', padding: '7px 10px', borderRadius: 7, border: '1px solid #DDD6FE', fontSize: 13, color: '#1A1A1A', outline: 'none', fontFamily: 'var(--font-sans)', resize: 'none', minHeight: 52, boxSizing: 'border-box' }}
            placeholder='e.g. "Q3 vendor contracts and SLA data are in the knowledge base"'
            value={context} onChange={e => setContext(e.target.value)}
          />
        </div>

        {/* Task */}
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: '#5B21B6', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 4 }}>
            Task <span style={{ color: '#B8B5AE', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>— what to do</span>
          </label>
          <textarea
            style={{ width: '100%', padding: '7px 10px', borderRadius: 7, border: '1px solid #DDD6FE', fontSize: 13, color: '#1A1A1A', outline: 'none', fontFamily: 'var(--font-sans)', resize: 'none', minHeight: 52, boxSizing: 'border-box' }}
            placeholder='e.g. "Identify vendors at risk of contract breach and rank by severity"'
            value={task} onChange={e => setTask(e.target.value)}
          />
        </div>

        {/* Row: Output format + Tone */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: '#5B21B6', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 4 }}>Output format</label>
            <select style={{ width: '100%', padding: '7px 10px', borderRadius: 7, border: '1px solid #DDD6FE', fontSize: 12, color: '#1A1A1A', background: '#fff', fontFamily: 'var(--font-sans)', outline: 'none' }}
              value={outputFormat} onChange={e => setOutputFormat(e.target.value)}>
              <option>structured report</option>
              <option>bullet list</option>
              <option>executive summary</option>
              <option>table</option>
              <option>JSON</option>
              <option>step-by-step guide</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: '#5B21B6', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 4 }}>Tone</label>
            <select style={{ width: '100%', padding: '7px 10px', borderRadius: 7, border: '1px solid #DDD6FE', fontSize: 12, color: '#1A1A1A', background: '#fff', fontFamily: 'var(--font-sans)', outline: 'none' }}
              value={tone} onChange={e => setTone(e.target.value)}>
              <option>professional</option>
              <option>concise</option>
              <option>detailed</option>
              <option>casual</option>
              <option>formal</option>
              <option>technical</option>
            </select>
          </div>
        </div>

        {/* Row: Length + Constraints */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: '#5B21B6', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 4 }}>Length</label>
            <select style={{ width: '100%', padding: '7px 10px', borderRadius: 7, border: '1px solid #DDD6FE', fontSize: 12, color: '#1A1A1A', background: '#fff', fontFamily: 'var(--font-sans)', outline: 'none' }}
              value={length} onChange={e => setLength(e.target.value)}>
              <option>brief</option>
              <option>moderate</option>
              <option>comprehensive</option>
              <option>exhaustive</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: 11, fontWeight: 600, color: '#5B21B6', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: 4 }}>Constraints</label>
            <input
              style={{ width: '100%', padding: '7px 10px', borderRadius: 7, border: '1px solid #DDD6FE', fontSize: 12, color: '#1A1A1A', outline: 'none', fontFamily: 'var(--font-sans)', boxSizing: 'border-box' }}
              placeholder='e.g. "no jargon, cite sources"'
              value={constraints} onChange={e => setConstraints(e.target.value)}
            />
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', paddingTop: 4, borderTop: '1px solid #EDE9FE' }}>
          <button onClick={onClose} style={{ padding: '7px 14px', borderRadius: 7, border: '1px solid #DDD6FE', background: '#fff', cursor: 'pointer', fontSize: 12, color: '#6D28D9', fontFamily: 'var(--font-sans)' }}>
            Cancel
          </button>
          <button
            onClick={build}
            disabled={!task.trim()}
            style={{ padding: '7px 16px', borderRadius: 7, border: 'none', background: task.trim() ? '#7C3AED' : '#DDD6FE', color: task.trim() ? '#fff' : '#B8B5AE', cursor: task.trim() ? 'pointer' : 'default', fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)' }}
          >
            ✦ Build & insert
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Send for Review Modal ────────────────────────────────────────────────────

function SendForReviewModal({
  onClose, onConfirm,
}: {
  onClose: () => void;
  onConfirm: (reviewer: string, note: string) => void;
}) {
  const reviewers = WORKSPACE_MEMBERS.filter(m => m.permissions.canReviewPrompts);
  const [selectedId, setSelectedId] = useState(reviewers[0]?.id || '');
  const [note, setNote] = useState('');

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">Send for review</span>
          <button className="btn btn-ghost" style={{ height: 28, padding: '0 10px' }} onClick={onClose}>✕</button>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label className="form-label">Reviewer</label>
          <select className="form-input form-select" value={selectedId} onChange={e => setSelectedId(e.target.value)}>
            {reviewers.map(r => (
              <option key={r.id} value={r.id}>{r.name} — {r.department}</option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label className="form-label">Note <span style={{ color: '#888780', fontWeight: 400 }}>(optional)</span></label>
          <textarea
            className="form-input form-textarea"
            placeholder="Add context for the reviewer…"
            value={note}
            onChange={e => setNote(e.target.value)}
            style={{ minHeight: 72 }}
          />
        </div>

        <div style={{ fontSize: 12, color: '#888780', padding: '10px 14px', background: '#F8F7F4', borderRadius: 8, marginBottom: 20, lineHeight: 1.5 }}>
          The output will be marked <strong style={{ color: '#92400E' }}>In Review</strong> in the Intelligence section. The reviewer will see an action item on their dashboard.
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            disabled={!selectedId}
            onClick={() => {
              const reviewer = reviewers.find(r => r.id === selectedId);
              onConfirm(reviewer?.name || 'Reviewer', note);
              onClose();
            }}
          >
            Send for review
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function S04_WorkspaceView() {
  const { currentPersona, currentWorkspaceId, setCurrentScreen, showToast } = useApp();
  const workspace = WORKSPACES.find(w => w.id === currentWorkspaceId) || WORKSPACES[0];

  // Left panel
  const [leftSection, setLeftSection] = useState<'threads' | 'knowledge' | 'intelligence' | 'members'>('threads');
  const [viewFile, setViewFile] = useState<WorkspaceFile | null>(null);

  // Conversation flow state
  const [flowStage, setFlowStage] = useState<FlowStage>('idle');
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [intentionText, setIntentionText] = useState('');
  const [inputValue, setInputValue] = useState('');
  const [contextFiles, setContextFiles] = useState<string[]>(['ff1', 'ff2', 'ff3']);
  const [cotStep, setCotStep] = useState(0);
  const [cotDone, setCotDone] = useState(false);
  const [outputStatus, setOutputStatus] = useState<'draft' | 'in_review'>('draft');
  const [reviewedBy, setReviewedBy] = useState('');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [scoringPhase, setScoringPhase] = useState<ScoringPhase>('scoring');
  const [selectedModel, setSelectedModel] = useState('claude-opus-4-6');
  const [promptAssistOpen, setPromptAssistOpen] = useState(false);
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight;
  }, [flowStage, cotStep, cotDone]);

  // Chain-of-thought animation: advance one step every 900ms
  useEffect(() => {
    if (flowStage !== 'executing' || cotDone) return;
    if (cotStep >= COT_STEPS.length) {
      const t = setTimeout(() => { setCotDone(true); setTimeout(() => setFlowStage('output_ready'), 500); }, 400);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setCotStep(s => s + 1), 900);
    return () => clearTimeout(t);
  }, [flowStage, cotStep, cotDone]);

  const submitIntention = () => {
    const text = inputValue.trim();
    if (!text) return;
    setIntentionText(text);
    setInputValue('');
    setFlowStage('plan_loading');
    setTimeout(() => {
      setFlowStage('plan_ready');
      setSelectedModel(PLAN_MODEL_RECOMMENDATION.modelId);
    }, 1800);
  };

  const runPlan = () => {
    setFlowStage('executing');
    setCotStep(0);
    setCotDone(false);
  };

  const handleSendForReview = (reviewer: string, _note: string) => {
    setOutputStatus('in_review');
    setReviewedBy(reviewer);
    showToast(`Sent to ${reviewer} for review — visible on their dashboard`);
  };

  // Simulate two-phase scoring delivery: scoring → partial (sync) → final (async)
  useEffect(() => {
    if (flowStage !== 'output_ready') return;
    setScoringPhase('scoring');
    const t1 = setTimeout(() => setScoringPhase('partial'), 420);
    const t2 = setTimeout(() => setScoringPhase('final'),   1300);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [flowStage]);

  const resetFlow = () => {
    setFlowStage('idle'); setIntentionText(''); setCotStep(0);
    setCotDone(false); setOutputStatus('draft'); setReviewedBy('');
    setScoringPhase('scoring'); setActiveThreadId(null);
  };

  const startNewConversation = () => {
    resetFlow();
    setActiveThreadId(null);
  };

  const intelligenceCount = INTELLIGENCE.filter(i => i.workspaceId === currentWorkspaceId).length;

  const LEFT_TABS: { id: typeof leftSection; icon: string; label: string; count: number }[] = [
    { id: 'threads',      icon: '💬', label: 'Threads',  count: MOCK_THREADS.length + 1 },
    { id: 'knowledge',    icon: '📁', label: 'Files',    count: WORKSPACE_FILES.length },
    { id: 'intelligence', icon: '✦',  label: 'Outputs',  count: intelligenceCount },
    { id: 'members',      icon: '👥', label: 'Team',     count: WORKSPACE_MEMBERS.length },
  ];

  const STATUS_PILL: Record<string, { bg: string; color: string; label: string }> = {
    complete:  { bg: '#D1FAE5', color: '#065F46', label: 'Complete' },
    in_review: { bg: '#FEF3C7', color: '#92400E', label: 'In Review' },
    draft:     { bg: '#F3F4F6', color: '#374151', label: 'Draft' },
  };

  return (
    <div style={{ display: 'flex', flex: 1, height: 'calc(100vh - 52px)', overflow: 'hidden' }}>

      {/* ── Left panel ─────────────────────────────────────────────── */}
      <div style={{ width: 288, minWidth: 288, background: '#fff', borderRight: '1px solid #D3D1C7', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Workspace identity */}
        <div style={{ padding: '14px 18px 12px', borderBottom: '1px solid #E8E6E0', flexShrink: 0 }}>
          <button onClick={() => setCurrentScreen('dashboard')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888780', fontSize: 11, fontFamily: 'var(--font-sans)', padding: 0, display: 'flex', alignItems: 'center', gap: 4, marginBottom: 6 }}>
            ← Dashboard
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 9, background: 'linear-gradient(135deg, #7C3AED, #D946EF)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <span style={{ fontSize: 15 }}>📂</span>
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#1A1A1A', lineHeight: 1.2 }}>{workspace.name}</div>
              <div style={{ fontSize: 11, color: '#888780', marginTop: 2 }}>
                {WORKSPACE_MEMBERS.length} members · {WORKSPACE_FILES.length} files
              </div>
            </div>
          </div>
        </div>

        {/* Tab bar — 4 icon+label tabs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderBottom: '1px solid #D3D1C7', flexShrink: 0, background: '#FAFAF9' }}>
          {LEFT_TABS.map(tab => {
            const active = leftSection === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setLeftSection(tab.id)}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  padding: '10px 4px 8px', border: 'none', cursor: 'pointer', position: 'relative',
                  background: active ? '#fff' : 'transparent',
                  borderBottom: active ? '2px solid #7C3AED' : '2px solid transparent',
                  transition: 'all 150ms ease', fontFamily: 'var(--font-sans)',
                }}
                onMouseEnter={e => { if (!active) (e.currentTarget as HTMLButtonElement).style.background = '#F5F3FF'; }}
                onMouseLeave={e => { if (!active) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
              >
                {/* Count badge */}
                {tab.count > 0 && (
                  <span style={{
                    position: 'absolute', top: 6, right: 6, minWidth: 15, height: 15, borderRadius: 999,
                    background: active ? '#7C3AED' : '#E8E6E0', color: active ? '#fff' : '#888780',
                    fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '0 3px',
                  }}>{tab.count}</span>
                )}
                <span style={{ fontSize: 16, lineHeight: 1, marginBottom: 3 }}>{tab.icon}</span>
                <span style={{ fontSize: 10, fontWeight: active ? 600 : 400, color: active ? '#7C3AED' : '#888780', letterSpacing: '0.01em' }}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div style={{ flex: 1, overflowY: 'auto' }}>

          {/* ── Threads tab ── */}
          {leftSection === 'threads' && (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
              {/* New conversation button */}
              <div style={{ padding: '12px 14px', borderBottom: '1px solid #F0EEE8', flexShrink: 0 }}>
                <button
                  onClick={startNewConversation}
                  style={{
                    width: '100%', padding: '9px 12px', borderRadius: 9, border: '1.5px dashed #C4B5FD',
                    background: activeThreadId === null ? '#F5F3FF' : 'transparent', cursor: 'pointer',
                    fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
                    color: activeThreadId === null ? '#7C3AED' : '#888780',
                    display: 'flex', alignItems: 'center', gap: 8, transition: 'all 150ms ease',
                  }}
                  onMouseEnter={e => { if (activeThreadId !== null) { const b = e.currentTarget as HTMLButtonElement; b.style.background = '#F5F3FF'; b.style.color = '#7C3AED'; } }}
                  onMouseLeave={e => { if (activeThreadId !== null) { const b = e.currentTarget as HTMLButtonElement; b.style.background = 'transparent'; b.style.color = '#888780'; } }}
                >
                  <span style={{ fontSize: 16 }}>✦</span>
                  <span>New conversation</span>
                  {activeThreadId === null && <span style={{ marginLeft: 'auto', fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 999, background: '#7C3AED', color: '#fff' }}>Active</span>}
                </button>
              </div>

              {/* Past threads */}
              <div style={{ flex: 1, overflowY: 'auto' }}>
                <div style={{ padding: '8px 14px 4px', fontSize: 10, fontWeight: 600, color: '#B8B5AE', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Recent
                </div>
                {MOCK_THREADS.map(t => {
                  const s = STATUS_PILL[t.status];
                  const isActive = activeThreadId === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => { setActiveThreadId(t.id); setLeftSection('threads'); }}
                      style={{
                        display: 'block', width: '100%', textAlign: 'left',
                        padding: '10px 14px', border: 'none', cursor: 'pointer',
                        borderBottom: '1px solid #F5F3F0', fontFamily: 'var(--font-sans)',
                        background: isActive ? '#F5F3FF' : 'transparent',
                        borderLeft: isActive ? '3px solid #7C3AED' : '3px solid transparent',
                        transition: 'all 120ms ease',
                      }}
                      onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = '#FAFAF9'; }}
                      onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 500, color: isActive ? '#5B21B6' : '#1A1A1A', marginBottom: 3, lineHeight: 1.35, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {t.title}
                      </div>
                      <div style={{ fontSize: 11, color: '#888780', marginBottom: 6, lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } as React.CSSProperties}>
                        {t.preview}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 9, fontWeight: 600, padding: '2px 7px', borderRadius: 999, background: s.bg, color: s.color }}>{s.label}</span>
                        <span style={{ fontSize: 10, color: '#C4B5AE', marginLeft: 'auto' }}>{t.date}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {leftSection === 'knowledge'    && <KnowledgeSection showToast={showToast} onViewFile={f => setViewFile(f)} />}
          {leftSection === 'intelligence' && <IntelligenceSection workspaceId={currentWorkspaceId} />}
          {leftSection === 'members'      && <MembersSection showToast={showToast} />}
        </div>
      </div>

      {/* ── Centre: conversation flow ──────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* Past thread view */}
        {activeThreadId !== null && (() => {
          const t = MOCK_THREADS.find(x => x.id === activeThreadId);
          if (!t) return null;
          const STATUS_COLOR: Record<string, { bg: string; color: string; label: string }> = {
            complete:  { bg: '#D1FAE5', color: '#065F46', label: 'Complete' },
            in_review: { bg: '#FEF3C7', color: '#92400E', label: 'In Review' },
            draft:     { bg: '#F3F4F6', color: '#374151', label: 'Draft' },
          };
          const s = STATUS_COLOR[t.status];
          return (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#F8F7F4' }}>
              {/* Header */}
              <div style={{ padding: '10px 24px', borderBottom: '1px solid #D3D1C7', background: '#fff', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                <button onClick={startNewConversation} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888780', fontSize: 16, lineHeight: 1, padding: '0 4px 0 0' }} title="Back to active conversation">←</button>
                <span style={{ fontSize: 14, fontWeight: 500, color: '#1A1A1A' }}>{t.title}</span>
                <span style={{ fontSize: 9, fontWeight: 600, padding: '2px 7px', borderRadius: 999, background: s.bg, color: s.color }}>{s.label}</span>
                <span style={{ fontSize: 11, color: '#B8B5AE', marginLeft: 'auto' }}>{t.date} · {t.model}</span>
              </div>

              {/* Past thread body */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* User prompt */}
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', justifyContent: 'flex-end' }}>
                  <div style={{ maxWidth: '70%', padding: '12px 16px', borderRadius: '16px 4px 16px 16px', background: '#EDE9FE', border: '1px solid #C4B5FD', fontSize: 14, color: '#1A1A1A', lineHeight: 1.6 }}>
                    {t.preview}
                  </div>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#7C3AED', color: '#fff', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{currentPersona.initials}</div>
                </div>

                {/* AI output */}
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                    <span style={{ fontSize: 15 }}>🧠</span>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ padding: '16px 18px', background: '#F5F3FF', border: '1px solid #C4B5FD', borderRadius: '4px 16px 16px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                        <span className="ai-badge" style={{ background: '#DDD6FE', color: '#5B21B6' }}>ReN3 AI</span>
                        <span style={{ fontSize: 11, color: '#888780' }}>{t.model}</span>
                        {t.status === 'in_review' && (
                          <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', borderRadius: 999, background: '#FEF3C7', color: '#92400E', marginLeft: 'auto' }}>⏳ Sent for review</span>
                        )}
                      </div>
                      <div style={{ fontSize: 13, color: '#1A1A1A', lineHeight: 1.75 }}>
                        {t.outputSnippet}
                      </div>
                    </div>
                    <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button className="btn btn-ghost" style={{ height: 32, padding: '0 14px', fontSize: 12 }}
                        onClick={() => showToast('Downloading artifact…')}>
                        ⬇️ Download
                      </button>
                      <button className="btn btn-ghost" style={{ height: 32, padding: '0 14px', fontSize: 12 }}
                        onClick={() => showToast('Artifact loaded to Intelligence')}>
                        📚 View in Library
                      </button>
                      <button className="btn btn-primary" style={{ height: 32, padding: '0 14px', fontSize: 12 }}
                        onClick={() => { startNewConversation(); setTimeout(() => setInputValue('Continue from: ' + t.preview), 50); }}>
                        ↩ Continue this thread
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Active conversation area */}
        {activeThreadId === null && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#F8F7F4' }}>

        {/* Header */}
        <div style={{
          padding: '10px 24px', borderBottom: '1px solid #D3D1C7', background: '#fff',
          display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
        }}>
          <span style={{ fontSize: 14, fontWeight: 500, color: '#1A1A1A' }}>AI Assistant</span>
          <span className="ai-badge">ReN3 AI</span>
        </div>

        {/* Progress stepper — always visible, orientates user at every stage */}
        <FlowStepper stage={flowStage} onReset={resetFlow} />

        {/* Thread */}
        <div ref={threadRef} style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* ── Getting started banner ── */}
          {!bannerDismissed && flowStage === 'idle' && (
            <div style={{ border: '1px solid #D3D1C7', borderRadius: 12, overflow: 'hidden', background: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <div style={{
                padding: '14px 20px', background: 'linear-gradient(135deg, #7C3AED 0%, #D946EF 100%)',
                display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12,
              }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: '#fff', marginBottom: 3 }}>Getting started with ReN3</div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.82)', lineHeight: 1.4 }}>
                    Follow the steps below to generate AI-powered outputs from your organisation's data
                  </div>
                </div>
                <button onClick={() => setBannerDismissed(true)} style={{
                  background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 6, color: '#fff',
                  width: 28, height: 28, cursor: 'pointer', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>✕</button>
              </div>
              <div style={{ padding: '16px 20px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                {FLOW_STAGES_META.map(step => (
                  <div key={step.n} style={{ display: 'flex', gap: 10, padding: '12px 14px', background: '#F8F7F4', borderRadius: 8, border: '1px solid #E8E6E0' }}>
                    <div style={{ width: 24, height: 24, borderRadius: '50%', background: '#EDE9FE', color: '#7C3AED', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                      {step.n}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#1A1A1A' }}>{step.label}</div>
                      <div style={{ fontSize: 11, color: '#888780', marginTop: 2, lineHeight: 1.4 }}>{step.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── User: intention bubble ── */}
          {intentionText && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', justifyContent: 'flex-end' }}>
              <div style={{
                maxWidth: '70%', padding: '12px 16px', borderRadius: '16px 4px 16px 16px',
                background: '#EDE9FE', border: '1px solid #C4B5FD', fontSize: 14, color: '#1A1A1A', lineHeight: 1.6,
              }}>{intentionText}</div>
              <div style={{
                width: 32, height: 32, borderRadius: '50%', background: '#7C3AED', color: '#fff',
                fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>{currentPersona.initials}</div>
            </div>
          )}

          {/* ── AI: planning indicator ── */}
          {flowStage === 'plan_loading' && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <span style={{ fontSize: 15 }}>🧠</span>
              </div>
              <div style={{ padding: '12px 16px', background: '#F5F3FF', border: '1px solid #C4B5FD', borderRadius: '4px 16px 16px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#6D28D9' }}>Planning your task…</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  {[0,1,2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#D946EF', animation: `pulse 1s ease-in-out ${i * 0.22}s infinite` }} />)}
                </div>
              </div>
            </div>
          )}

          {/* ── AI: plan bubble ── */}
          {(flowStage === 'plan_ready' || flowStage === 'executing' || flowStage === 'output_ready') && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                <span style={{ fontSize: 15 }}>🧠</span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ padding: '16px 18px', background: '#F5F3FF', border: '1px solid #C4B5FD', borderRadius: '4px 16px 16px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                    <span className="ai-badge" style={{ background: '#C4B5FD', color: '#5B21B6' }}>ReN3 AI</span>
                    <span style={{ fontSize: 12, color: '#6D28D9' }}>Here's my plan for your task</span>
                  </div>

                  {/* Plan steps */}
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#7C3AED', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Planned steps</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                      {PLAN_STEPS.map((step, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                          <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#EDE9FE', color: '#7C3AED', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                            {idx + 1}
                          </div>
                          <span style={{ fontSize: 13, color: '#1A1A1A', lineHeight: 1.55 }}>{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Suggested files */}
                  <div style={{ marginBottom: flowStage === 'plan_ready' ? 14 : 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#7C3AED', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                      Files from your knowledge base
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {FLOW_FILES.slice(0, 3).map(f => {
                        const inCtx = contextFiles.includes(f.id);
                        return (
                          <div key={f.id} style={{
                            display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px',
                            background: inCtx ? '#EDE9FE' : '#fff', borderRadius: 8,
                            border: `1px solid ${inCtx ? '#C4B5FD' : '#D3D1C7'}`, transition: 'all 150ms ease',
                          }}>
                            <span style={{ fontSize: 16 }}>{f.icon}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 12, fontWeight: 500, color: '#1A1A1A' }}>{f.name}</div>
                              <div style={{ fontSize: 10, color: '#888780', fontFamily: 'var(--font-mono)' }}>{f.path}</div>
                            </div>
                            {flowStage === 'plan_ready' ? (
                              <button onClick={() => setContextFiles(cs => inCtx ? cs.filter(id => id !== f.id) : [...cs, f.id])} style={{
                                padding: '3px 10px', borderRadius: 999, cursor: 'pointer', fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-sans)',
                                background: inCtx ? '#7C3AED' : 'transparent', color: inCtx ? '#fff' : '#7C3AED',
                                border: inCtx ? '1px solid #7C3AED' : '1px solid #7C3AED',
                              }}>
                                {inCtx ? '✓ In context' : '+ Add'}
                              </button>
                            ) : (
                              inCtx && <span style={{ fontSize: 10, fontWeight: 600, color: '#7C3AED', padding: '2px 8px', borderRadius: 999, background: '#EDE9FE' }}>✓</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Suggested data source (only when still in plan_ready) */}
                  {flowStage === 'plan_ready' && (
                    <div style={{ padding: '10px 12px', background: 'rgba(217,70,239,0.08)', borderRadius: 8, border: '1px solid #C4B5FD', display: 'flex', gap: 10, marginTop: 12 }}>
                      <span style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }}>💡</span>
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#6D28D9' }}>Recommended: Connect Salesforce</div>
                        <div style={{ fontSize: 11, color: '#5B21B6', marginTop: 2, lineHeight: 1.4 }}>
                          Pull live contract values and renewal dates from your Salesforce opportunities to enrich this assessment.
                        </div>
                        <button onClick={() => showToast('Salesforce OAuth flow would open here')} style={{
                          marginTop: 6, fontSize: 11, fontWeight: 600, color: '#7C3AED',
                          background: 'none', border: '1px solid #C4B5FD', borderRadius: 6,
                          padding: '3px 10px', cursor: 'pointer', fontFamily: 'var(--font-sans)',
                        }}>
                          Connect Salesforce →
                        </button>
                      </div>
                    </div>
                  )}

                  {/* LLM recommendation card */}
                  {flowStage === 'plan_ready' && (() => {
                    const rec = LLM_MODELS.find(m => m.id === PLAN_MODEL_RECOMMENDATION.modelId)!;
                    return (
                      <div style={{ marginTop: 14, padding: '12px 14px', background: '#EDE9FE', borderRadius: 10, border: '1px solid #C4B5FD' }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: '#5B21B6', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                          🤖 Recommended model for this task
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                          <div style={{ width: 34, height: 34, borderRadius: 8, background: '#7C3AED', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
                            {rec.providerIcon}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: '#1A1A1A' }}>{rec.name}</div>
                            <div style={{ fontSize: 11, color: '#888780' }}>{rec.provider} · {rec.contextK}K ctx · {rec.speed}</div>
                          </div>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            {rec.strengths.slice(0, 2).map(s => (
                              <span key={s} style={{ fontSize: 9, padding: '2px 7px', borderRadius: 999, background: '#fff', border: '1px solid #C4B5FD', color: '#5B21B6', fontWeight: 500 }}>{s}</span>
                            ))}
                          </div>
                        </div>
                        <div style={{ fontSize: 12, color: '#444441', lineHeight: 1.5, marginBottom: 10 }}>
                          {PLAN_MODEL_RECOMMENDATION.reason}
                        </div>
                        <div style={{ fontSize: 11, color: '#888780', marginBottom: 6, fontWeight: 500 }}>Alternatives:</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {PLAN_MODEL_RECOMMENDATION.alternatives.map(alt => {
                            const m = LLM_MODELS.find(x => x.id === alt.modelId)!;
                            return (
                              <div key={alt.modelId} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '5px 8px', background: '#fff', borderRadius: 6, border: '1px solid #DDD6FE' }}>
                                <span style={{ fontSize: 11, fontWeight: 500, color: '#1A1A1A', flexShrink: 0 }}>{m.name}</span>
                                <span style={{ fontSize: 11, color: '#888780', flex: 1 }}>— {alt.tradeoff}</span>
                                <button onClick={() => setSelectedModel(alt.modelId)} style={{
                                  fontSize: 10, padding: '2px 8px', borderRadius: 999, border: '1px solid #C4B5FD',
                                  background: selectedModel === alt.modelId ? '#7C3AED' : 'transparent',
                                  color: selectedModel === alt.modelId ? '#fff' : '#7C3AED',
                                  cursor: 'pointer', fontFamily: 'var(--font-sans)', fontWeight: 600, flexShrink: 0,
                                }}>
                                  {selectedModel === alt.modelId ? '✓ Selected' : 'Use'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                        <div style={{ marginTop: 8, fontSize: 11, color: '#888780' }}>
                          Model pre-selected in the input below — change via the model selector any time.
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Run CTA — only in plan_ready */}
                {flowStage === 'plan_ready' && (
                  <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <button className="btn btn-primary" style={{ height: 36, padding: '0 20px', display: 'flex', alignItems: 'center', gap: 6 }} onClick={runPlan}>
                      ▶ Run plan
                      <span style={{ fontSize: 11, opacity: 0.85 }}>({contextFiles.length} files in context)</span>
                    </button>
                    <button className="btn btn-ghost" style={{ height: 36, fontSize: 12 }}
                      onClick={() => { setFlowStage('idle'); setIntentionText(''); }}>
                      Start over
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── AI: chain of thought ── */}
          {(flowStage === 'executing' || (flowStage === 'output_ready' && cotDone)) && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                <span style={{ fontSize: 15 }}>{cotDone ? '✅' : '⚙️'}</span>
              </div>
              <div style={{ flex: 1, padding: '14px 16px', background: '#fff', border: '1px solid #D3D1C7', borderRadius: '4px 16px 16px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <span className="ai-badge" style={{ background: cotDone ? '#EDE9FE' : '#F5F3FF', color: cotDone ? '#7C3AED' : '#D946EF' }}>
                    {cotDone ? 'Complete' : 'Working…'}
                  </span>
                  <span style={{ fontSize: 11, color: '#888780' }}>Chain of thought</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {COT_STEPS.map((step, idx) => {
                    const done = idx < cotStep;
                    const running = idx === cotStep && !cotDone;
                    return (
                      <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 10, opacity: done || running ? 1 : 0.3, transition: 'opacity 300ms ease' }}>
                        <div style={{
                          width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10,
                          background: done ? '#7C3AED' : running ? '#F5F3FF' : '#F8F7F4',
                          color: done ? '#fff' : running ? '#D946EF' : '#888780',
                          border: running ? '1.5px solid #D946EF' : 'none',
                          transition: 'all 300ms ease',
                        }}>
                          {done ? '✓' : running ? '·' : idx + 1}
                        </div>
                        <span style={{ flex: 1, fontSize: 12, color: done ? '#1A1A1A' : '#444441', transition: 'color 300ms' }}>{step.text}</span>
                        <span style={{ fontSize: 10, color: '#B8B5AE', fontFamily: 'var(--font-mono)', flexShrink: 0 }}>{step.tool}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── AI: output ── */}
          {flowStage === 'output_ready' && (
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#F5F3FF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                <span style={{ fontSize: 15 }}>🧠</span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>

                {/* In Review badge */}
                {outputStatus === 'in_review' && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', background: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: 999, marginBottom: 10, fontSize: 12, fontWeight: 600, color: '#92400E' }}>
                    ⏳ In Review — sent to {reviewedBy}
                  </div>
                )}

                <div style={{ padding: '16px 18px', background: '#F5F3FF', border: '1px solid #C4B5FD', borderRadius: '4px 16px 16px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                    <span className="ai-badge" style={{ background: '#C4B5FD', color: '#5B21B6' }}>ReN3 AI</span>
                    <span style={{ fontSize: 12, color: '#6D28D9' }}>Output</span>
                  </div>

                  {/* Content */}
                  <div style={{ fontSize: 13, color: '#1A1A1A', lineHeight: 1.75, whiteSpace: 'pre-line', marginBottom: 18 }}>
                    {OUTPUT_CONTENT}
                  </div>

                  {/* Confidence score — full spec breakdown */}
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>
                      Confidence
                    </div>
                    <ConfidenceScore
                      ctx={scoringPhase === 'scoring' ? null : scoringPhase === 'partial' ? SCORING_PARTIAL : SCORING_FINAL}
                      phase={scoringPhase}
                    />
                  </div>

                  {/* Citations */}
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>Sources</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {OUTPUT_CITATIONS.map((c, i) => (
                        <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                          <span style={{ fontSize: 10, fontWeight: 700, color: '#7C3AED', background: '#EDE9FE', width: 18, height: 18, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>{i + 1}</span>
                          <span style={{ fontSize: 12, color: '#444441', fontFamily: 'var(--font-mono)', lineHeight: 1.5 }}>{c}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action buttons */}
                <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button className="btn btn-primary" style={{ height: 34, padding: '0 16px', fontSize: 12, gap: 6 }}
                    onClick={() => setShowReviewModal(true)} disabled={outputStatus === 'in_review'}>
                    📤 {outputStatus === 'in_review' ? 'In Review' : 'Send for review'}
                  </button>
                  <button className="btn btn-ghost" style={{ height: 34, padding: '0 16px', fontSize: 12 }}
                    onClick={() => showToast('Downloading vendor_risk_assessment_q3_2024.docx…')}>
                    ⬇️ Download
                  </button>
                  <button className="btn btn-ghost" style={{ height: 34, padding: '0 16px', fontSize: 12, borderColor: '#D946EF', color: '#D946EF' }}
                    onClick={() => setCurrentScreen('builder')}>
                    ⚡ Create automation
                  </button>
                  <button className="btn btn-ghost" style={{ height: 34, padding: '0 16px', fontSize: 12 }}
                    onClick={() => showToast('Artifact saved to Intelligence')}>
                    💾 Save artifact
                  </button>
                </div>
                <div style={{ marginTop: 8, fontSize: 12, color: '#888780' }}>
                  Want changes? Describe refinements below and I'll update the output.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Input area ── */}
        <div style={{ padding: '12px 24px', borderTop: '1px solid #D3D1C7', background: '#fff', flexShrink: 0, boxShadow: '0 -2px 8px rgba(0,0,0,0.06)', position: 'relative', zIndex: 10 }}>

          {/* Context file chips (plan_ready stage) */}
          {flowStage === 'plan_ready' && contextFiles.length > 0 && (
            <div style={{ marginBottom: 8, display: 'flex', flexWrap: 'wrap', gap: 4, paddingBottom: 8, borderBottom: '1px solid #EDE9FE' }}>
              <span style={{ fontSize: 11, color: '#888780', alignSelf: 'center', marginRight: 2 }}>Context:</span>
              {contextFiles.map(fid => {
                const f = FLOW_FILES.find(x => x.id === fid);
                if (!f) return null;
                return (
                  <div key={fid} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '2px 8px 2px 6px', borderRadius: 999, background: '#EDE9FE', border: '1px solid #C4B5FD', fontSize: 11, color: '#7C3AED' }}>
                    <span>{f.icon}</span>
                    <span style={{ fontWeight: 500 }}>{f.name}</span>
                    <button onClick={() => setContextFiles(cs => cs.filter(id => id !== fid))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: 11, padding: 0, lineHeight: 1, marginLeft: 2 }}>✕</button>
                  </div>
                );
              })}
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 999, border: '1px dashed #C4B5FD', fontSize: 11, color: '#9CA3AF', cursor: 'default' }}>
                + drag files here
              </div>
            </div>
          )}

          {flowStage !== 'executing' && flowStage !== 'plan_loading' && (
            <div style={{ position: 'relative' }}>
              {/* Prompt assistant popup */}
              {promptAssistOpen && (
                <PromptAssistant
                  onInsert={text => setInputValue(text)}
                  onClose={() => setPromptAssistOpen(false)}
                />
              )}

              {/* Model selector row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                {/* Model dropdown */}
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={() => setModelDropdownOpen(o => !o)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '4px 10px', borderRadius: 7, border: '1px solid #DDD6FE',
                      background: '#F5F3FF', cursor: 'pointer', fontFamily: 'var(--font-sans)',
                      fontSize: 12, color: '#5B21B6', fontWeight: 500,
                    }}
                  >
                    <span style={{ fontSize: 11 }}>{LLM_MODELS.find(m => m.id === selectedModel)?.providerIcon}</span>
                    <span>{LLM_MODELS.find(m => m.id === selectedModel)?.name}</span>
                    <span style={{ fontSize: 9, color: '#9CA3AF' }}>▼</span>
                  </button>
                  {modelDropdownOpen && (
                    <div style={{
                      position: 'absolute', bottom: 'calc(100% + 4px)', left: 0,
                      width: 280, background: '#fff', border: '1px solid #DDD6FE', borderRadius: 10,
                      boxShadow: '0 8px 24px rgba(124,58,237,0.15)', zIndex: 200, overflow: 'hidden',
                    }}>
                      <div style={{ padding: '8px 12px', borderBottom: '1px solid #EDE9FE', fontSize: 11, fontWeight: 600, color: '#5B21B6', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Select model
                      </div>
                      {LLM_MODELS.map(m => (
                        <button key={m.id} onClick={() => { setSelectedModel(m.id); setModelDropdownOpen(false); }} style={{
                          display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '9px 12px',
                          background: selectedModel === m.id ? '#F5F3FF' : '#fff', border: 'none', cursor: 'pointer',
                          fontFamily: 'var(--font-sans)', textAlign: 'left', borderBottom: '1px solid #F3F4F6',
                          transition: 'background 100ms',
                        }}
                          onMouseEnter={e => { if (selectedModel !== m.id) (e.currentTarget as HTMLButtonElement).style.background = '#FAFAF9'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = selectedModel === m.id ? '#F5F3FF' : '#fff'; }}
                        >
                          <span style={{ fontSize: 13, flexShrink: 0 }}>{m.providerIcon}</span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 12, fontWeight: 500, color: '#1A1A1A' }}>{m.name}</div>
                            <div style={{ fontSize: 10, color: '#888780' }}>{m.provider} · {m.contextK}K · {m.speed}</div>
                          </div>
                          {selectedModel === m.id && <span style={{ fontSize: 11, color: '#7C3AED', fontWeight: 700, flexShrink: 0 }}>✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Prompt assistant trigger */}
                <button
                  onClick={() => setPromptAssistOpen(o => !o)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 7,
                    border: `1px solid ${promptAssistOpen ? '#7C3AED' : '#DDD6FE'}`,
                    background: promptAssistOpen ? '#EDE9FE' : '#F5F3FF', cursor: 'pointer',
                    fontFamily: 'var(--font-sans)', fontSize: 12,
                    color: promptAssistOpen ? '#7C3AED' : '#888780', fontWeight: 500,
                  }}
                >
                  ✦ Prompt assistant
                </button>
              </div>

              {/* Input row */}
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  style={{
                    flex: 1, padding: '10px 14px', borderRadius: 10, border: '1px solid #D3D1C7',
                    fontSize: 14, color: '#1A1A1A', background: '#fff', outline: 'none',
                    fontFamily: 'var(--font-sans)',
                  }}
                  placeholder={
                    flowStage === 'idle'
                      ? 'What do you want to achieve? e.g. "Create a vendor risk assessment for Q3"'
                      : flowStage === 'plan_ready'
                      ? 'Add any additional context or files before running…'
                      : 'Ask for changes, add files, or refine the output…'
                  }
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (flowStage === 'output_ready') {
                        if (inputValue.trim()) { showToast('Refinement requested — re-running with updated context'); setInputValue(''); }
                      } else {
                        submitIntention();
                      }
                    }
                  }}
                />
                <button
                  className="btn btn-primary"
                  style={{ height: 42, padding: '0 20px', fontSize: 13 }}
                  disabled={!inputValue.trim()}
                  onClick={() => {
                    if (flowStage === 'output_ready') {
                      if (inputValue.trim()) { showToast('Refinement requested — re-running with updated context'); setInputValue(''); }
                    } else {
                      submitIntention();
                    }
                  }}
                >
                  {flowStage === 'idle' ? 'Plan →' : flowStage === 'output_ready' ? 'Refine' : 'Add'}
                </button>
              </div>
            </div>
          )}

          {flowStage === 'idle' && (
            <div style={{ marginTop: 6, fontSize: 11, color: '#B8B5AE' }}>
              Tip: try "Generate a vendor risk assessment for Q3 contracts" · Use Prompt assistant to structure your request
            </div>
          )}
        </div>
        </div>
        )}
      </div>

      {/* Modals */}
      {showReviewModal && (
        <SendForReviewModal onClose={() => setShowReviewModal(false)} onConfirm={handleSendForReview} />
      )}
      {viewFile && <FileViewerPane file={viewFile} onClose={() => setViewFile(null)} showToast={showToast} />}
    </div>
  );
}
