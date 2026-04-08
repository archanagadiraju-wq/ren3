import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { WORKFLOW_NODES } from '../data/mock';
import NodeCard from '../components/NodeCard';

// ─── Types ────────────────────────────────────────────────────────────────────

type NodeStatus = 'idle' | 'running' | 'success' | 'error';
type NodeType = 'trigger' | 'read' | 'write' | 'ai' | 'condition';
type DataType = 'file' | 'json' | 'variable' | 'prompt';

interface InputPort  { id: string; name: string; type: DataType; source: string; required: boolean; }
interface OutputPort { id: string; name: string; type: DataType; description: string; }

interface NodeConfig {
  name: string; tool: string; prompt: string; threshold: number;
  inputs: InputPort[]; outputs: OutputPort[];
}

interface TypedConnection {
  from: string; to: string;
  fromPort: string; toPort: string;
  dataType: DataType;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const NODE_TYPES = [
  { type: 'trigger' as NodeType, label: 'Trigger', icon: '⚡', desc: 'Schedule or event start' },
  { type: 'read'    as NodeType, label: 'Read',    icon: '📥', desc: 'Fetch data from source' },
  { type: 'write'   as NodeType, label: 'Write',   icon: '📤', desc: 'Send to destination' },
  { type: 'ai'      as NodeType, label: 'AI',      icon: '✦',  desc: 'ReN3 AI processing' },
  { type: 'condition' as NodeType, label: 'Condition', icon: '◇', desc: 'Branch on criteria' },
];

const TYPE_META: Record<DataType, { bg: string; border: string; text: string; icon: string; label: string }> = {
  file:     { bg: '#FAE8FF', border: '#E879F9', text: '#9333EA', icon: '📁', label: 'file'     },
  json:     { bg: '#FEF3C7', border: '#F59E0B', text: '#92400E', icon: '{}', label: 'JSON'     },
  variable: { bg: '#EDE9FE', border: '#7C3AED', text: '#5B21B6', icon: '$',  label: 'variable' },
  prompt:   { bg: '#D1FAE5', border: '#059669', text: '#065F46', icon: '✏',  label: 'prompt'   },
};

const EDGE_COLORS: Record<DataType, string> = {
  file: '#D946EF', json: '#F59E0B', variable: '#7C3AED', prompt: '#059669',
};

// ─── Initial node config data ─────────────────────────────────────────────────

const INITIAL_CONFIGS: Record<string, NodeConfig> = {
  n1: {
    name: 'Schedule Trigger', tool: 'cron.weekly', prompt: '', threshold: 75,
    inputs: [],
    outputs: [
      { id: 'o1', name: 'trigger_event', type: 'json',     description: 'Cron event metadata (timestamp, schedule)' },
    ],
  },
  n2: {
    name: 'Jira Fetch', tool: 'jira.get_issues', prompt: '', threshold: 75,
    inputs: [
      { id: 'i1', name: 'trigger',     type: 'variable', source: '{{n1.trigger_event}}', required: true },
    ],
    outputs: [
      { id: 'o1', name: 'issues',      type: 'json',     description: 'Array of Jira issue objects' },
      { id: 'o2', name: 'attachments', type: 'file',     description: 'Any attached files from issues' },
    ],
  },
  n3: {
    name: 'AI Summarise', tool: 'claude.summarise',
    prompt: 'Summarise the following Jira issues into a weekly digest:\n\n{{issues}}\n\nGroup by priority (Critical, High, Medium, Low). For each group list the key items concisely. End with a recommended action list.',
    threshold: 80,
    inputs: [
      { id: 'i1', name: 'issues',      type: 'json',     source: '{{n2.issues}}',      required: true  },
      { id: 'i2', name: 'attachments', type: 'file',     source: '{{n2.attachments}}', required: false },
    ],
    outputs: [
      { id: 'o1', name: 'summary',     type: 'variable', description: 'Markdown summary text' },
      { id: 'o2', name: 'report_file', type: 'file',     description: 'Formatted .docx report' },
      { id: 'o3', name: 'confidence',  type: 'variable', description: 'Confidence score 0–1' },
      { id: 'o4', name: 'metadata',    type: 'json',     description: 'Run metadata (tokens, latency)' },
    ],
  },
  n4: {
    name: 'Confidence OK?', tool: 'threshold.check', prompt: '', threshold: 75,
    inputs: [
      { id: 'i1', name: 'score',   type: 'variable', source: '{{n3.confidence}}', required: true },
    ],
    outputs: [
      { id: 'o1', name: 'passed',  type: 'variable', description: 'true if score ≥ threshold' },
      { id: 'o2', name: 'result',  type: 'json',     description: 'Full check result object' },
    ],
  },
  n5: {
    name: 'Send Report', tool: 'outlook.send_email', prompt: '', threshold: 75,
    inputs: [
      { id: 'i1', name: 'attachment', type: 'file',     source: '{{n3.report_file}}', required: true  },
      { id: 'i2', name: 'body',       type: 'variable', source: '{{n3.summary}}',     required: false },
    ],
    outputs: [
      { id: 'o1', name: 'send_status', type: 'variable', description: 'Delivery status (sent/failed)' },
    ],
  },
  n6: {
    name: 'Flag for Review', tool: 'slack.post_message',
    prompt: 'Low confidence on weekly digest (score: {{score}}). Please review:\n\n{{summary}}',
    threshold: 75,
    inputs: [
      { id: 'i1', name: 'summary', type: 'variable', source: '{{n3.summary}}',    required: true  },
      { id: 'i2', name: 'score',   type: 'variable', source: '{{n3.confidence}}', required: false },
    ],
    outputs: [
      { id: 'o1', name: 'slack_ts', type: 'variable', description: 'Slack message timestamp' },
    ],
  },
};

const TYPED_CONNECTIONS: TypedConnection[] = [
  { from: 'n1', to: 'n2', fromPort: 'trigger_event', toPort: 'trigger',     dataType: 'json'     },
  { from: 'n2', to: 'n3', fromPort: 'issues',         toPort: 'issues',      dataType: 'json'     },
  { from: 'n2', to: 'n3', fromPort: 'attachments',    toPort: 'attachments', dataType: 'file'     },
  { from: 'n3', to: 'n4', fromPort: 'confidence',     toPort: 'score',       dataType: 'variable' },
  { from: 'n3', to: 'n5', fromPort: 'report_file',    toPort: 'attachment',  dataType: 'file'     },
  { from: 'n3', to: 'n5', fromPort: 'summary',        toPort: 'body',        dataType: 'variable' },
  { from: 'n4', to: 'n6', fromPort: 'passed',         toPort: 'score',       dataType: 'variable' },
  { from: 'n3', to: 'n6', fromPort: 'summary',        toPort: 'summary',     dataType: 'variable' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getNodeCenter(node: typeof WORKFLOW_NODES[0]) {
  return { x: node.x + 100, y: node.y + 50 };
}

// Bezier point at t=0.5: B(0.5) = 0.125*P0 + 0.375*P1 + 0.375*P2 + 0.125*P3
function bezierMid(x0: number, y0: number, x3: number, y3: number) {
  const midX = (x0 + x3) / 2;
  const bx = 0.125 * x0 + 0.375 * midX + 0.375 * midX + 0.125 * x3;
  const by = 0.125 * y0 + 0.375 * y0  + 0.375 * y3   + 0.125 * y3;
  return { x: bx, y: by };
}

// ─── TypeBadge ────────────────────────────────────────────────────────────────

function TypeBadge({ type, size = 'sm' }: { type: DataType; size?: 'sm' | 'xs' }) {
  const m = TYPE_META[type];
  const p = size === 'xs' ? '1px 6px' : '2px 8px';
  const fs = size === 'xs' ? 10 : 11;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 3,
      padding: p, borderRadius: 999, border: `1px solid ${m.border}`,
      background: m.bg, color: m.text, fontSize: fs, fontWeight: 600,
      fontFamily: 'var(--font-mono)', flexShrink: 0,
    }}>
      {m.icon} {m.label}
    </span>
  );
}

// ─── ConnectorLines ───────────────────────────────────────────────────────────

function ConnectorLines({
  nodes, statuses, connections,
}: {
  nodes: typeof WORKFLOW_NODES;
  statuses: Record<string, NodeStatus>;
  connections: TypedConnection[];
}) {
  // Group connections by from→to pair to offset parallel edges
  const pairKey = (c: TypedConnection) => `${c.from}→${c.to}`;
  const grouped: Record<string, TypedConnection[]> = {};
  for (const c of connections) {
    const k = pairKey(c);
    if (!grouped[k]) grouped[k] = [];
    grouped[k].push(c);
  }

  return (
    <svg style={{ position: 'absolute', inset: 0, pointerEvents: 'none', width: '100%', height: '100%', zIndex: 1 }}>
      <defs>
        {(['file','json','variable','prompt'] as DataType[]).map(dt => (
          <marker key={dt} id={`arrow-${dt}`} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L0,6 L8,3 z" fill={EDGE_COLORS[dt]} />
          </marker>
        ))}
      </defs>

      {Object.values(grouped).flatMap(group =>
        group.map((conn, edgeIdx) => {
          const fromNode = nodes.find(n => n.id === conn.from);
          const toNode   = nodes.find(n => n.id === conn.to);
          if (!fromNode || !toNode) return null;

          const from = getNodeCenter(fromNode);
          const to   = getNodeCenter(toNode);
          const midX = (from.x + to.x) / 2;

          // Offset parallel edges vertically
          const offset = (edgeIdx - (group.length - 1) / 2) * 16;
          const fy = from.y + offset;
          const ty = to.y + offset;

          const d = `M ${from.x} ${fy} C ${midX} ${fy} ${midX} ${ty} ${to.x} ${ty}`;
          const mid = bezierMid(from.x, fy, to.x, ty);
          const isActive = statuses[conn.from] === 'success' || statuses[conn.from] === 'running';
          const color = EDGE_COLORS[conn.dataType];
          const m = TYPE_META[conn.dataType];

          return (
            <g key={`${conn.from}-${conn.to}-${conn.fromPort}`}>
              <path
                d={d}
                fill="none"
                stroke={isActive ? color : '#D3D1C7'}
                strokeWidth={isActive ? 2 : 1.5}
                strokeDasharray={statuses[conn.from] === 'running' ? '6 3' : undefined}
                markerEnd={`url(#arrow-${conn.dataType})`}
                opacity={isActive ? 1 : 0.6}
              />
              {/* Edge label pill */}
              <g transform={`translate(${mid.x}, ${mid.y})`}>
                <rect
                  x={-28} y={-10} width={56} height={20} rx={10}
                  fill={isActive ? color : '#F8F7F4'}
                  stroke={isActive ? color : '#D3D1C7'}
                  strokeWidth={1}
                  opacity={0.95}
                />
                <text
                  x={0} y={1}
                  textAnchor="middle" dominantBaseline="middle"
                  fill={isActive ? '#fff' : m.text}
                  fontSize={9} fontWeight={700} fontFamily="monospace"
                >
                  {m.icon} {conn.fromPort}
                </text>
              </g>
            </g>
          );
        })
      )}
    </svg>
  );
}

// ─── PortRow ──────────────────────────────────────────────────────────────────

function PortRow({
  port, kind, allNodes, configValues, onChange, onDelete,
}: {
  port: InputPort | OutputPort;
  kind: 'input' | 'output';
  allNodes: typeof WORKFLOW_NODES;
  configValues: Record<string, NodeConfig>;
  onChange: (updated: InputPort | OutputPort) => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const isInput = kind === 'input';
  const inp = port as InputPort;
  const out = port as OutputPort;

  // Collect all available output refs from all nodes
  const availableRefs: string[] = [];
  for (const node of allNodes) {
    const cfg = configValues[node.id];
    if (cfg) {
      for (const op of cfg.outputs) {
        availableRefs.push(`{{${node.id}.${op.name}}}`);
      }
    }
  }

  const m = TYPE_META[port.type];

  return (
    <div style={{
      border: `1px solid ${expanded ? m.border : '#E8E6E0'}`,
      borderRadius: 8, overflow: 'hidden',
      transition: 'border-color 150ms ease',
    }}>
      {/* Row header */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px',
          background: expanded ? m.bg : '#fff', cursor: 'pointer', transition: 'background 150ms',
        }}
        onClick={() => setExpanded(e => !e)}
      >
        <TypeBadge type={port.type} size="xs" />
        <span style={{ flex: 1, fontSize: 12, fontWeight: 600, color: '#1A1A1A', fontFamily: 'var(--font-mono)' }}>
          {port.name || <span style={{ color: '#888780', fontStyle: 'italic' }}>unnamed</span>}
        </span>
        {isInput && (
          <span style={{ fontSize: 10, color: inp.required ? '#B91C1C' : '#888780' }}>
            {inp.required ? 'required' : 'optional'}
          </span>
        )}
        {!isInput && out.description && (
          <span style={{ fontSize: 10, color: '#888780', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {out.description}
          </span>
        )}
        <button
          onClick={e => { e.stopPropagation(); onDelete(); }}
          style={{ width: 18, height: 18, border: 'none', background: 'none', cursor: 'pointer', color: '#B8B5AE', fontSize: 12, lineHeight: 1, padding: 0, flexShrink: 0 }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = '#B91C1C'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = '#B8B5AE'; }}
        >×</button>
        <span style={{ fontSize: 9, color: m.text, flexShrink: 0 }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {/* Expanded editor */}
      {expanded && (
        <div style={{ padding: '10px 12px', borderTop: `1px solid ${m.border}`, display: 'flex', flexDirection: 'column', gap: 8, background: '#fff' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {/* Name */}
            <div>
              <div style={{ fontSize: 10, color: '#888780', marginBottom: 3, fontWeight: 500 }}>Name</div>
              <input
                className="form-input"
                value={port.name}
                onChange={e => onChange({ ...port, name: e.target.value })}
                style={{ fontSize: 12, height: 30, fontFamily: 'var(--font-mono)' }}
                placeholder="port_name"
              />
            </div>
            {/* Type */}
            <div>
              <div style={{ fontSize: 10, color: '#888780', marginBottom: 3, fontWeight: 500 }}>Type</div>
              <select
                className="form-input form-select"
                value={port.type}
                onChange={e => onChange({ ...port, type: e.target.value as DataType })}
                style={{ fontSize: 12, height: 30 }}
              >
                <option value="file">📁 file</option>
                <option value="json">{'{}'} JSON</option>
                <option value="variable">$ variable</option>
                <option value="prompt">✏ prompt</option>
              </select>
            </div>
          </div>

          {/* Input: source binding */}
          {isInput && (
            <div>
              <div style={{ fontSize: 10, color: '#888780', marginBottom: 3, fontWeight: 500 }}>
                Source binding
                <span style={{ color: '#B8B5AE', fontWeight: 400 }}> — reference or literal</span>
              </div>
              <input
                className="form-input"
                value={inp.source}
                onChange={e => onChange({ ...inp, source: e.target.value })}
                style={{ fontSize: 12, height: 30, fontFamily: 'var(--font-mono)' }}
                placeholder="{{node_id.port_name}}"
              />
              {availableRefs.length > 0 && (
                <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                  {availableRefs.map(ref => (
                    <button
                      key={ref}
                      onClick={() => onChange({ ...inp, source: ref })}
                      style={{
                        padding: '1px 7px', borderRadius: 4, border: '1px solid #D3D1C7',
                        background: inp.source === ref ? '#EDE9FE' : '#F8F7F4',
                        color: inp.source === ref ? '#7C3AED' : '#888780',
                        fontSize: 10, cursor: 'pointer', fontFamily: 'var(--font-mono)',
                        fontWeight: inp.source === ref ? 600 : 400,
                      }}
                    >{ref}</button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Input: required toggle */}
          {isInput && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={inp.required}
                onChange={e => onChange({ ...inp, required: e.target.checked })}
                style={{ accentColor: '#7C3AED', width: 14, height: 14 }}
              />
              <span style={{ fontSize: 12, color: '#444441' }}>Required — block execution if missing</span>
            </label>
          )}

          {/* Output: description */}
          {!isInput && (
            <div>
              <div style={{ fontSize: 10, color: '#888780', marginBottom: 3, fontWeight: 500 }}>Description</div>
              <input
                className="form-input"
                value={out.description}
                onChange={e => onChange({ ...out, description: e.target.value })}
                style={{ fontSize: 12, height: 30 }}
                placeholder="What this output contains"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function S08_WorkflowBuilder() {
  const { showToast } = useApp();
  const [workflowName, setWorkflowName] = useState('Weekly Digest');
  const [editingName, setEditingName] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('n1');
  const [nodeStatuses, setNodeStatuses] = useState<Record<string, NodeStatus>>(
    Object.fromEntries(WORKFLOW_NODES.map(n => [n.id, 'idle']))
  );
  const [testing, setTesting] = useState(false);
  const [testPassed, setTestPassed] = useState(false);
  const [canActivate, setCanActivate] = useState(false);
  const [status, setStatus] = useState<'Active' | 'Draft' | 'Testing'>('Active');
  const [configValues, setConfigValues] = useState<Record<string, NodeConfig>>(INITIAL_CONFIGS);
  const [connections] = useState<TypedConnection[]>(TYPED_CONNECTIONS);
  const [configSection, setConfigSection] = useState<'inputs' | 'prompt' | 'outputs' | 'settings'>('inputs');

  const handleTestRun = () => {
    if (testing) return;
    setTesting(true);
    setTestPassed(false);
    setStatus('Testing');
    setNodeStatuses(Object.fromEntries(WORKFLOW_NODES.map(n => [n.id, 'idle'])));
    const nodeOrder = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];
    nodeOrder.forEach((nodeId, i) => {
      setTimeout(() => setNodeStatuses(prev => ({ ...prev, [nodeId]: 'running' })), i * 600);
      setTimeout(() => {
        setNodeStatuses(prev => ({ ...prev, [nodeId]: 'success' }));
        if (i === nodeOrder.length - 1) {
          setTesting(false); setTestPassed(true); setCanActivate(true); setStatus('Active');
          showToast('Test passed — all nodes completed successfully');
        }
      }, i * 600 + 500);
    });
  };

  const updateConfig = (id: string, patch: Partial<NodeConfig>) =>
    setConfigValues(prev => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  const updateInput = (nodeId: string, portId: string, updated: InputPort) =>
    setConfigValues(prev => ({
      ...prev,
      [nodeId]: { ...prev[nodeId], inputs: prev[nodeId].inputs.map(p => p.id === portId ? updated : p) },
    }));

  const updateOutput = (nodeId: string, portId: string, updated: OutputPort) =>
    setConfigValues(prev => ({
      ...prev,
      [nodeId]: { ...prev[nodeId], outputs: prev[nodeId].outputs.map(p => p.id === portId ? updated : p) },
    }));

  const addInput = (nodeId: string) => {
    const id = `i${Date.now()}`;
    setConfigValues(prev => ({
      ...prev,
      [nodeId]: { ...prev[nodeId], inputs: [...prev[nodeId].inputs, { id, name: '', type: 'variable', source: '', required: false }] },
    }));
  };

  const addOutput = (nodeId: string) => {
    const id = `o${Date.now()}`;
    setConfigValues(prev => ({
      ...prev,
      [nodeId]: { ...prev[nodeId], outputs: [...prev[nodeId].outputs, { id, name: '', type: 'variable', description: '' }] },
    }));
  };

  const deleteInput  = (nodeId: string, portId: string) =>
    setConfigValues(prev => ({ ...prev, [nodeId]: { ...prev[nodeId], inputs:  prev[nodeId].inputs.filter(p => p.id !== portId) } }));
  const deleteOutput = (nodeId: string, portId: string) =>
    setConfigValues(prev => ({ ...prev, [nodeId]: { ...prev[nodeId], outputs: prev[nodeId].outputs.filter(p => p.id !== portId) } }));

  const selectedNode   = WORKFLOW_NODES.find(n => n.id === selectedNodeId);
  const selectedConfig = selectedNodeId ? configValues[selectedNodeId] : null;

  const SECTION_TABS = [
    { id: 'inputs' as const,   label: 'Inputs',   count: selectedConfig?.inputs.length },
    { id: 'prompt' as const,   label: 'Prompt',   count: null },
    { id: 'outputs' as const,  label: 'Outputs',  count: selectedConfig?.outputs.length },
    { id: 'settings' as const, label: 'Settings', count: null },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 52px)', overflow: 'hidden' }}>

      {/* ── Toolbar ── */}
      <div style={{ height: 52, borderBottom: '1px solid #D3D1C7', background: '#fff', display: 'flex', alignItems: 'center', padding: '0 20px', gap: 16, flexShrink: 0 }}>
        {editingName ? (
          <input className="form-input" value={workflowName} onChange={e => setWorkflowName(e.target.value)}
            onBlur={() => setEditingName(false)} onKeyDown={e => { if (e.key === 'Enter') setEditingName(false); }}
            autoFocus style={{ width: 200, height: 32, fontSize: 14, fontWeight: 500 }} />
        ) : (
          <div onClick={() => setEditingName(true)} style={{ fontSize: 15, fontWeight: 500, color: '#1A1A1A', cursor: 'text', display: 'flex', alignItems: 'center', gap: 6 }}>
            {workflowName}
            <span style={{ fontSize: 11, color: '#888780' }}>✏</span>
          </div>
        )}
        <span className={`badge ${status === 'Active' ? 'badge-teal' : status === 'Testing' ? 'badge-amber' : 'badge-neutral'}`}>
          {testing ? 'Testing…' : status}
        </span>
        <div style={{ flex: 1 }} />
        {testPassed && <span style={{ fontSize: 12, color: '#7C3AED', display: 'flex', alignItems: 'center', gap: 6 }}>✓ Test passed</span>}
        <button className="btn btn-ghost" onClick={handleTestRun} disabled={testing} style={{ fontSize: 13 }}>
          {testing ? <><span className="loading-spinner" /> Testing…</> : '▶ Test run'}
        </button>
        <button className="btn btn-primary" disabled={!canActivate && status !== 'Active'} style={{ fontSize: 13 }}
          onClick={() => { setStatus('Active'); showToast('Workflow activated'); }}>
          Activate
        </button>
      </div>

      {/* ── Body ── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* ── Left palette ── */}
        <div style={{ width: 200, borderRight: '1px solid #D3D1C7', background: '#fff', padding: 16, overflow: 'auto', flexShrink: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
            Node types
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {NODE_TYPES.map(nt => (
              <div key={nt.type} draggable style={{
                padding: '10px 12px', border: '1px solid #D3D1C7',
                borderLeft: `3px solid ${nt.type === 'ai' ? '#7C3AED' : nt.type === 'condition' ? '#F59E0B' : '#0D9488'}`,
                borderRadius: 8, cursor: 'grab', background: '#fff', transition: 'all 150ms', userSelect: 'none',
              }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#F8F7F4'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = '#fff'; }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16 }}>{nt.icon}</span>
                  <span style={{ fontSize: 13, fontWeight: 500, color: '#1A1A1A' }}>{nt.label}</span>
                </div>
                <div style={{ fontSize: 11, color: '#888780', marginTop: 4 }}>{nt.desc}</div>
              </div>
            ))}
          </div>

          {/* Data type legend */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #E8E6E0' }}>
            <div style={{ fontSize: 11, fontWeight: 500, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Data types</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {(Object.keys(TYPE_META) as DataType[]).map(dt => (
                <div key={dt} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <TypeBadge type={dt} size="xs" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Canvas ── */}
        <div className="canvas-area" style={{ zIndex: 0, position: 'relative' }}>
          <ConnectorLines nodes={WORKFLOW_NODES} statuses={nodeStatuses} connections={connections} />
          {WORKFLOW_NODES.map(node => {
            const cfg = configValues[node.id];
            return (
              <div key={node.id} style={{ position: 'absolute', left: node.x, top: node.y, zIndex: 2 }}>
                {/* Input port strip */}
                {cfg?.inputs.length > 0 && (
                  <div style={{ position: 'absolute', top: -20, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 3, pointerEvents: 'none' }}>
                    {cfg.inputs.map(ip => (
                      <div key={ip.id} title={`in: ${ip.name} (${ip.type})`} style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: TYPE_META[ip.type].border, border: '1.5px solid #fff',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                      }} />
                    ))}
                  </div>
                )}
                <NodeCard
                  label={cfg?.name || node.label}
                  type={node.type as NodeType}
                  tool={cfg?.tool || node.tool}
                  status={nodeStatuses[node.id] || 'idle'}
                  selected={selectedNodeId === node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  x={0} y={0}
                />
                {/* Output port strip */}
                {cfg?.outputs.length > 0 && (
                  <div style={{ position: 'absolute', bottom: -20, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 3, pointerEvents: 'none' }}>
                    {cfg.outputs.map(op => (
                      <div key={op.id} title={`out: ${op.name} (${op.type})`} style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: TYPE_META[op.type].border, border: '1.5px solid #fff',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                      }} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {WORKFLOW_NODES.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon">◇</div>
              <div>Drop nodes here to build your workflow</div>
            </div>
          )}
        </div>

        {/* ── Right config panel ── */}
        {selectedNode && selectedConfig && (
          <div style={{ width: 340, borderLeft: '1px solid #D3D1C7', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>

            {/* Config panel header */}
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #D3D1C7', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 20 }}>{NODE_TYPES.find(t => t.type === selectedNode.type)?.icon}</span>
                  <div>
                    <span className={`badge ${selectedNode.type === 'ai' ? 'badge-purple' : selectedNode.type === 'condition' ? 'badge-amber' : 'badge-teal'}`} style={{ fontSize: 11 }}>
                      {selectedNode.type.toUpperCase()}
                    </span>
                    <div style={{ fontSize: 10, color: '#888780', marginTop: 2 }}>ID: {selectedNode.id}</div>
                  </div>
                </div>
                <button onClick={() => setSelectedNodeId(null)} style={{ width: 26, height: 26, border: '1px solid #D3D1C7', borderRadius: 6, background: 'transparent', cursor: 'pointer', color: '#888780', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
              </div>

              {/* Node name */}
              <input
                className="form-input"
                value={selectedConfig.name}
                onChange={e => updateConfig(selectedNodeId as string, { name: e.target.value })}
                style={{ fontSize: 14, fontWeight: 500, height: 34 }}
              />
            </div>

            {/* Section tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid #D3D1C7', flexShrink: 0 }}>
              {SECTION_TABS.map(tab => (
                <button key={tab.id} onClick={() => setConfigSection(tab.id)} style={{
                  flex: 1, padding: '8px 4px', border: 'none', background: 'transparent',
                  borderBottom: configSection === tab.id ? '2px solid #7C3AED' : '2px solid transparent',
                  cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500,
                  color: configSection === tab.id ? '#7C3AED' : '#888780',
                }}>
                  {tab.label}
                  {tab.count != null && tab.count > 0 && (
                    <span style={{ marginLeft: 4, fontSize: 10, padding: '1px 4px', borderRadius: 999, background: configSection === tab.id ? '#EDE9FE' : '#F8F7F4', color: configSection === tab.id ? '#7C3AED' : '#888780' }}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Section content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 18px' }}>

              {/* ── Inputs ── */}
              {configSection === 'inputs' && (
                <div>
                  <div style={{ fontSize: 12, color: '#888780', lineHeight: 1.5, marginBottom: 12 }}>
                    Define what data this node receives. Reference outputs from upstream nodes using <code style={{ fontSize: 11, background: '#F8F7F4', padding: '1px 4px', borderRadius: 3 }}>{'{{node_id.port_name}}'}</code>
                  </div>
                  {selectedConfig.inputs.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '20px 0', color: '#888780', fontSize: 12 }}>
                      No inputs defined — this node starts from scratch or is a trigger.
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {selectedConfig.inputs.map(port => (
                      <PortRow
                        key={port.id} port={port} kind="input"
                        allNodes={WORKFLOW_NODES} configValues={configValues}
                        onChange={updated => updateInput(selectedNodeId as string, port.id, updated as InputPort)}
                        onDelete={() => deleteInput(selectedNodeId as string, port.id)}
                      />
                    ))}
                  </div>
                  <button
                    onClick={() => addInput(selectedNodeId as string)}
                    style={{
                      marginTop: 10, width: '100%', padding: '8px 0', border: '1px dashed #C4B5FD',
                      borderRadius: 8, background: 'transparent', cursor: 'pointer',
                      fontSize: 12, color: '#7C3AED', fontWeight: 500, fontFamily: 'var(--font-sans)',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#EDE9FE'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                  >
                    + Add input port
                  </button>
                </div>
              )}

              {/* ── Prompt ── */}
              {configSection === 'prompt' && (
                <div>
                  <div style={{ fontSize: 12, color: '#888780', lineHeight: 1.5, marginBottom: 10 }}>
                    The prompt sent to the AI. Use <code style={{ fontSize: 11, background: '#F8F7F4', padding: '1px 4px', borderRadius: 3 }}>{'{{port_name}}'}</code> to inject input values.
                  </div>
                  <textarea
                    className="form-input form-textarea"
                    value={selectedConfig.prompt}
                    onChange={e => updateConfig(selectedNodeId as string, { prompt: e.target.value })}
                    style={{ minHeight: 160, fontSize: 13, lineHeight: 1.6, fontFamily: 'var(--font-sans)' }}
                    placeholder="Enter the prompt for this node. Use {{input_name}} to reference inputs…"
                  />

                  {/* Variable token chips */}
                  {selectedConfig.inputs.length > 0 && (
                    <div style={{ marginTop: 10 }}>
                      <div style={{ fontSize: 11, color: '#888780', marginBottom: 6 }}>Insert variable</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {selectedConfig.inputs.map(ip => (
                          <button
                            key={ip.id}
                            onClick={() => updateConfig(selectedNodeId as string, { prompt: selectedConfig.prompt + `{{${ip.name}}}` })}
                            style={{
                              padding: '2px 8px', borderRadius: 4, border: '1px solid #C4B5FD',
                              background: '#EDE9FE', color: '#7C3AED', fontSize: 11,
                              cursor: 'pointer', fontFamily: 'var(--font-mono)', fontWeight: 500,
                            }}
                          >{`{{${ip.name}}}`}</button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Confidence threshold */}
                  {(selectedNode.type === 'ai' || selectedNode.type === 'condition') && (
                    <div style={{ marginTop: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: 12, fontWeight: 500, color: '#444441' }}>Confidence threshold</span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: selectedConfig.threshold >= 75 ? '#7C3AED' : '#F59E0B' }}>
                          {selectedConfig.threshold}%
                        </span>
                      </div>
                      <input
                        type="range" min={0} max={100} value={selectedConfig.threshold}
                        onChange={e => updateConfig(selectedNodeId as string, { threshold: parseInt(e.target.value) })}
                        style={{ width: '100%', accentColor: '#7C3AED' }}
                      />
                      <div style={{ fontSize: 11, color: selectedConfig.threshold >= 75 ? '#7C3AED' : '#F59E0B', marginTop: 2 }}>
                        {selectedConfig.threshold >= 75 ? '✓ High confidence required' : '⚠ Low threshold — review recommended'}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── Outputs ── */}
              {configSection === 'outputs' && (
                <div>
                  <div style={{ fontSize: 12, color: '#888780', lineHeight: 1.5, marginBottom: 12 }}>
                    Define what this node produces. Downstream nodes reference these as <code style={{ fontSize: 11, background: '#F8F7F4', padding: '1px 4px', borderRadius: 3 }}>{`{{${selectedNodeId}.port_name}}`}</code>
                  </div>
                  {selectedConfig.outputs.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '20px 0', color: '#888780', fontSize: 12 }}>
                      No outputs defined — add outputs for downstream nodes to use.
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {selectedConfig.outputs.map(port => (
                      <PortRow
                        key={port.id} port={port} kind="output"
                        allNodes={WORKFLOW_NODES} configValues={configValues}
                        onChange={updated => updateOutput(selectedNodeId as string, port.id, updated as OutputPort)}
                        onDelete={() => deleteOutput(selectedNodeId as string, port.id)}
                      />
                    ))}
                  </div>
                  <button
                    onClick={() => addOutput(selectedNodeId as string)}
                    style={{
                      marginTop: 10, width: '100%', padding: '8px 0', border: '1px dashed #D946EF',
                      borderRadius: 8, background: 'transparent', cursor: 'pointer',
                      fontSize: 12, color: '#D946EF', fontWeight: 500, fontFamily: 'var(--font-sans)',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#FAE8FF'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                  >
                    + Add output port
                  </button>

                  {/* Output reference preview */}
                  {selectedConfig.outputs.length > 0 && (
                    <div style={{ marginTop: 14, padding: '10px 12px', background: '#F8F7F4', borderRadius: 8, border: '1px solid #E8E6E0' }}>
                      <div style={{ fontSize: 10, fontWeight: 600, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                        Reference tokens
                      </div>
                      {selectedConfig.outputs.map(op => (
                        <div key={op.id} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                          <TypeBadge type={op.type} size="xs" />
                          <code style={{ fontSize: 11, color: '#444441', flex: 1 }}>{`{{${selectedNodeId}.${op.name || '…'}}}`}</code>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Settings ── */}
              {configSection === 'settings' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="form-group">
                    <label className="form-label">Tool</label>
                    <select
                      className="form-input form-select"
                      value={selectedConfig.tool}
                      onChange={e => updateConfig(selectedNodeId as string, { tool: e.target.value })}
                    >
                      <option value="cron.weekly">cron.weekly</option>
                      <option value="cron.daily">cron.daily</option>
                      <option value="jira.get_issues">jira.get_issues</option>
                      <option value="jira.get_projects">jira.get_projects</option>
                      <option value="claude.summarise">claude.summarise</option>
                      <option value="claude.analyse">claude.analyse</option>
                      <option value="claude.format_pdf">claude.format_pdf</option>
                      <option value="threshold.check">threshold.check</option>
                      <option value="outlook.send_email">outlook.send_email</option>
                      <option value="slack.post_message">slack.post_message</option>
                      <option value="sharepoint.upload_file">sharepoint.upload_file</option>
                    </select>
                  </div>

                  <div style={{ padding: '10px 12px', background: '#F8F7F4', borderRadius: 8, border: '1px solid #E8E6E0' }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Node summary</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
                        <span style={{ color: '#888780', width: 60 }}>Inputs</span>
                        <span style={{ color: '#1A1A1A', fontWeight: 500 }}>{selectedConfig.inputs.length} port{selectedConfig.inputs.length !== 1 ? 's' : ''}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
                        <span style={{ color: '#888780', width: 60 }}>Outputs</span>
                        <span style={{ color: '#1A1A1A', fontWeight: 500 }}>{selectedConfig.outputs.length} port{selectedConfig.outputs.length !== 1 ? 's' : ''}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
                        <span style={{ color: '#888780', width: 60 }}>Prompt</span>
                        <span style={{ color: '#1A1A1A', fontWeight: 500 }}>{selectedConfig.prompt ? `${selectedConfig.prompt.length} chars` : '—'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Config panel footer */}
            <div style={{ padding: '12px 18px', borderTop: '1px solid #D3D1C7', display: 'flex', gap: 8, flexShrink: 0 }}>
              <button className="btn btn-ghost" style={{ flex: 1, fontSize: 12, height: 32 }}
                onClick={() => showToast('Testing node…')}>
                Test node
              </button>
              <button className="btn btn-danger" style={{ fontSize: 12, height: 32, padding: '0 12px' }}
                onClick={() => { setSelectedNodeId(null); showToast('Node deleted'); }}>
                Delete
              </button>
            </div>

            {/* Run status */}
            {nodeStatuses[selectedNode.id] !== 'idle' && (
              <div style={{
                margin: '0 18px 14px', padding: '10px 12px', borderRadius: 8,
                background: nodeStatuses[selectedNode.id] === 'success' ? '#D1FAE5' : nodeStatuses[selectedNode.id] === 'running' ? '#EDE9FE' : '#FEE2E2',
              }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: nodeStatuses[selectedNode.id] === 'success' ? '#065F46' : nodeStatuses[selectedNode.id] === 'running' ? '#7C3AED' : '#B91C1C' }}>
                  {nodeStatuses[selectedNode.id] === 'success' ? '✓ Node completed successfully' :
                   nodeStatuses[selectedNode.id] === 'running'  ? '⟳ Running…' : '✗ Node failed'}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
