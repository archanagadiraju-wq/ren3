import React from 'react';

type NodeType = 'trigger' | 'read' | 'write' | 'ai' | 'condition';
type NodeStatus = 'idle' | 'running' | 'success' | 'error';

interface NodeCardProps {
  label: string;
  type: NodeType;
  tool: string;
  status: NodeStatus;
  selected?: boolean;
  onClick?: () => void;
  x: number;
  y: number;
}

const typeLabels: Record<NodeType, string> = {
  trigger: 'Trigger',
  read: 'Read',
  write: 'Write',
  ai: 'AI',
  condition: 'Condition',
};

const typeIcons: Record<NodeType, string> = {
  trigger: '⚡',
  read: '📥',
  write: '📤',
  ai: '✦',
  condition: '◇',
};

export default function NodeCard({ label, type, tool, status, selected, onClick, x, y }: NodeCardProps) {
  return (
    <div
      className={`node-card ${selected ? 'selected' : ''}`}
      style={{ left: x, top: y }}
      onClick={onClick}
    >
      <div className={`node-top-border ${type}`} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, marginTop: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 14 }}>{typeIcons[type]}</span>
          <span style={{
            fontSize: 11,
            fontWeight: 500,
            color: type === 'ai' ? 'var(--purple-dark)' : type === 'condition' ? 'var(--amber-text)' : 'var(--teal)',
            background: type === 'ai' ? 'var(--purple-light)' : type === 'condition' ? 'var(--amber-bg)' : 'var(--teal-light)',
            padding: '1px 6px',
            borderRadius: 'var(--radius-pill)',
          }}>
            {typeLabels[type]}
          </span>
        </div>
        <div className={`node-status ${status}`} />
      </div>
      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--neutral-900)', marginBottom: 6 }}>{label}</div>
      <div className="tool-pill" style={{ fontSize: 11 }}>{tool}</div>
    </div>
  );
}
