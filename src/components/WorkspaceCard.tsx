import React from 'react';

interface WorkspaceCardProps {
  name: string;
  members: number;
  dataSources: number;
  lastActive: string;
  owned: boolean;
  aiActive: boolean;
  onClick: () => void;
}

export default function WorkspaceCard({
  name,
  members,
  dataSources,
  lastActive,
  owned,
  aiActive,
  onClick,
}: WorkspaceCardProps) {
  return (
    <div className="card workspace-card" onClick={onClick} style={{ paddingLeft: 23 }}>
      <div className={`left-border ${owned ? 'owned' : aiActive ? 'ai-active' : ''}`} />

      <div className="flex items-center justify-between mb-4" style={{ marginBottom: 12 }}>
        <div className="card-title">{name}</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {owned && <span className="badge badge-teal">Owner</span>}
          {aiActive && <span className="badge badge-purple">AI Active</span>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 20, marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 600, color: 'var(--neutral-900)' }}>{members}</div>
          <div className="text-muted">members</div>
        </div>
        <div>
          <div style={{ fontSize: 20, fontWeight: 600, color: 'var(--neutral-900)' }}>{dataSources}</div>
          <div className="text-muted">sources</div>
        </div>
      </div>

      <div className="flex items-center gap-2" style={{ gap: 6 }}>
        <span className="dot dot-teal" style={{ width: 6, height: 6 }} />
        <span className="text-muted">Active {lastActive}</span>
      </div>
    </div>
  );
}
