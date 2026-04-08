import React, { useState } from 'react';
import {
  SHAREPOINT_TREE, GDRIVE_TREE, NFS_TREE, SLACK_TREE,
  SALESFORCE_OBJECTS, SALESFORCE_QUERIES,
  INTELLIGENCE,
  type KnowledgeNode, type NodeStatus, type Intelligence, type SharingLevel,
} from '../data/mock';
import { useApp } from '../contexts/AppContext';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatBytes(b: number) {
  if (b >= 1048576) return (b / 1048576).toFixed(1) + ' MB';
  if (b >= 1024) return (b / 1024).toFixed(0) + ' KB';
  return b + ' B';
}

function formatDate(d: Date) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

const FILE_ICONS: Record<string, string> = {
  docx: '📄', xlsx: '📊', pptx: '📑', pdf: '📕', md: '📝',
  figma: '🎨', txt: '📃', csv: '📋', drawio: '🗂', json: '{ }',
  sheets: '📊', default: '📄',
};

function fileIcon(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  return FILE_ICONS[ext] || FILE_ICONS.default;
}

const NODE_ICONS: Record<string, string> = {
  site: '🏛', drive: '💾', library: '📚', folder: '📁',
  channel: '#', workspace_folder: '💬', file: '',
};

const STATUS_DOT: Record<NodeStatus, React.CSSProperties> = {
  indexed:     { background: '#7C3AED' },
  indexing:    { background: '#D946EF', animation: 'pulse 1s infinite' },
  not_indexed: { background: '#D3D1C7' },
};

const SHARING_BADGE: Record<SharingLevel, { bg: string; color: string; label: string }> = {
  restricted: { bg: '#FEE2E2', color: '#B91C1C', label: 'Restricted' },
  team:       { bg: '#EDE9FE', color: '#7C3AED', label: 'Team' },
  org:        { bg: '#D1FAE5', color: '#065F46', label: 'Org' },
};

const TYPE_BADGE: Record<string, string> = {
  pdf: '#FEE2E2', xlsx: '#D1FAE5', docx: '#EDE9FE',
  md: '#F8F7F4', pptx: '#FAE8FF', json: '#FEF9C3',
};

// ─── Tree node component ──────────────────────────────────────────────────────

function TreeNode({
  node,
  depth = 0,
  onToggleIndex,
}: {
  node: KnowledgeNode;
  depth?: number;
  onToggleIndex: (id: string, current: NodeStatus) => void;
}) {
  const [open, setOpen] = useState(depth < 2);
  const isContainer = node.type !== 'file' && node.type !== 'channel';
  const isChannel = node.type === 'channel';
  const isFile = node.type === 'file';

  return (
    <div>
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '6px 8px',
          paddingLeft: 8 + depth * 20,
          borderRadius: 6,
          cursor: isContainer ? 'pointer' : 'default',
          transition: 'background 150ms ease',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#F8F7F4'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
        onClick={() => isContainer && setOpen(o => !o)}
      >
        {/* Expand chevron */}
        {isContainer && (
          <span style={{ fontSize: 10, color: '#888780', width: 12, flexShrink: 0 }}>
            {open ? '▼' : '▶'}
          </span>
        )}
        {!isContainer && <span style={{ width: 12, flexShrink: 0 }} />}

        {/* Icon */}
        <span style={{ fontSize: isFile ? 14 : 16, flexShrink: 0 }}>
          {isFile ? fileIcon(node.name) : isChannel ? (node.name.startsWith('@') ? '👤' : '#') : NODE_ICONS[node.type] || '📁'}
        </span>

        {/* Name */}
        <span style={{ flex: 1, fontSize: 13, color: '#1A1A1A', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {node.name}
        </span>

        {/* Item count for containers */}
        {isContainer && node.itemCount !== undefined && (
          <span style={{ fontSize: 11, color: '#888780', flexShrink: 0 }}>{node.itemCount} items</span>
        )}

        {/* Channel message count */}
        {isChannel && node.itemCount && (
          <span style={{ fontSize: 11, color: '#888780', flexShrink: 0 }}>{node.itemCount.toLocaleString()} msgs</span>
        )}

        {/* Size for files */}
        {isFile && node.sizeBytes && (
          <span style={{ fontSize: 11, color: '#888780', flexShrink: 0, marginRight: 8 }}>{formatBytes(node.sizeBytes)}</span>
        )}

        {/* Status dot + actions */}
        {node.status && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
            <span style={{
              width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
              ...STATUS_DOT[node.status],
            }} title={node.status} />
            {node.status === 'indexed' && (
              <>
                {node.indexedAt && (
                  <span style={{ fontSize: 11, color: '#888780' }}>Indexed {node.indexedAt}</span>
                )}
                <button
                  onClick={() => onToggleIndex(node.id, node.status!)}
                  style={{
                    fontSize: 11, padding: '2px 8px', borderRadius: 999,
                    border: '1px solid #FECACA', background: 'transparent', color: '#B91C1C',
                    cursor: 'pointer', transition: 'all 150ms ease',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#FEE2E2'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                >
                  Remove
                </button>
              </>
            )}
            {node.status === 'indexing' && (
              <span style={{ fontSize: 11, color: '#D946EF' }}>Indexing…</span>
            )}
            {node.status === 'not_indexed' && (
              <button
                onClick={() => onToggleIndex(node.id, node.status!)}
                style={{
                  fontSize: 11, padding: '2px 8px', borderRadius: 999,
                  border: '1px solid #7C3AED', background: 'transparent', color: '#7C3AED',
                  cursor: 'pointer', transition: 'all 150ms ease',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#EDE9FE'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
              >
                Import
              </button>
            )}
          </div>
        )}
      </div>

      {/* Children */}
      {isContainer && open && node.children && (
        <div>
          {node.children.map(child => (
            <TreeNode key={child.id} node={child} depth={depth + 1} onToggleIndex={onToggleIndex} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Salesforce query panel ──────────────────────────────────────────────────

function SalesforcePanel() {
  const [selectedQuery, setSelectedQuery] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [builderObject, setBuilderObject] = useState('Account');
  const [showBuilder, setShowBuilder] = useState(false);

  const activeQuery = SALESFORCE_QUERIES.find(q => q.id === selectedQuery);
  const activeObject = SALESFORCE_OBJECTS.find(o => o.name === builderObject);

  return (
    <div style={{ display: 'flex', height: '100%', gap: 0 }}>
      {/* Saved queries list */}
      <div style={{ width: 260, borderRight: '1px solid #D3D1C7', padding: 20, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: '#1A1A1A' }}>Saved queries</span>
          <button
            className="btn btn-ghost"
            style={{ height: 28, padding: '0 10px', fontSize: 12 }}
            onClick={() => setShowBuilder(true)}
          >
            + New
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {SALESFORCE_QUERIES.map(q => (
            <div
              key={q.id}
              onClick={() => { setSelectedQuery(q.id); setShowBuilder(false); }}
              style={{
                padding: '10px 12px', borderRadius: 8, cursor: 'pointer',
                background: selectedQuery === q.id ? '#EDE9FE' : 'transparent',
                border: selectedQuery === q.id ? '1px solid #7C3AED' : '1px solid transparent',
                transition: 'all 150ms ease',
              }}
              onMouseEnter={e => { if (selectedQuery !== q.id) (e.currentTarget as HTMLDivElement).style.background = '#F8F7F4'; }}
              onMouseLeave={e => { if (selectedQuery !== q.id) (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
            >
              <div style={{ fontSize: 13, fontWeight: 500, color: '#1A1A1A', marginBottom: 4 }}>{q.name}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#7C3AED' }}>{q.recordCount.toLocaleString()}</span>
                <span style={{ fontSize: 11, color: '#888780' }}>records · {q.lastRun}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Query detail / builder */}
      <div style={{ flex: 1, padding: 24, overflow: 'auto' }}>
        {showBuilder && (
          <div>
            <div style={{ fontSize: 15, fontWeight: 500, color: '#1A1A1A', marginBottom: 16 }}>New SOQL query</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
              <div className="form-group">
                <label className="form-label">Object</label>
                <select className="form-input form-select" value={builderObject} onChange={e => setBuilderObject(e.target.value)}>
                  {SALESFORCE_OBJECTS.map(o => <option key={o.id} value={o.name}>{o.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Query name</label>
                <input className="form-input" placeholder="e.g. Open Opportunities > $50k" />
              </div>
            </div>
            {activeObject && (
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label className="form-label">Fields</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {activeObject.fields.map(f => (
                    <label key={f.name} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, cursor: 'pointer' }}>
                      <input type="checkbox" style={{ accentColor: '#7C3AED' }} defaultChecked={['Id', 'Name'].includes(f.name)} />
                      <span style={{ color: '#444441' }}>{f.label}</span>
                      <span style={{ fontSize: 11, color: '#888780' }}>({f.type})</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label">WHERE clause (optional)</label>
              <input className="form-input" placeholder="e.g. Amount > 50000 AND StageName != 'Closed Lost'" />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary">Run query</button>
              <button className="btn btn-ghost" onClick={() => setShowBuilder(false)}>Cancel</button>
            </div>
          </div>
        )}

        {!showBuilder && !activeQuery && (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <div style={{ fontWeight: 500, color: '#444441' }}>Select a query</div>
            <p style={{ fontSize: 13, color: '#888780' }}>Choose a saved query to view results, or create a new one.</p>
          </div>
        )}

        {!showBuilder && activeQuery && (
          <div>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 500, color: '#1A1A1A', marginBottom: 4 }}>{activeQuery.name}</div>
                <div style={{ fontSize: 13, color: '#888780' }}>Last run: {activeQuery.lastRun} · {activeQuery.recordCount.toLocaleString()} records</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary" style={{ height: 32, padding: '0 14px', fontSize: 13 }}
                  onClick={() => setPreviewOpen(true)}>
                  Preview results
                </button>
                <button className="btn btn-primary" style={{ height: 32, padding: '0 14px', fontSize: 13 }}>
                  Re-run
                </button>
              </div>
            </div>

            {/* SOQL */}
            <div style={{
              background: '#F8F7F4', border: '1px solid #D3D1C7', borderRadius: 8,
              padding: '12px 16px', fontFamily: 'var(--font-mono)', fontSize: 13,
              color: '#7C3AED', lineHeight: 1.6, marginBottom: 20, wordBreak: 'break-word',
            }}>
              {activeQuery.soql}
            </div>

            {/* Preview table inline */}
            <div style={{ fontSize: 13, fontWeight: 500, color: '#444441', marginBottom: 10 }}>
              Preview — first {activeQuery.preview.length} of {activeQuery.recordCount} records
            </div>
            <div style={{ border: '1px solid #D3D1C7', borderRadius: 8, overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr>
                    {Object.keys(activeQuery.preview[0]).map(col => (
                      <th key={col} style={{
                        padding: '8px 12px', textAlign: 'left', fontSize: 11,
                        fontWeight: 500, color: '#888780', textTransform: 'uppercase',
                        letterSpacing: '0.04em', borderBottom: '1px solid #D3D1C7',
                        background: '#F8F7F4',
                      }}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeQuery.preview.map((row, i) => (
                    <tr key={i} style={{ borderTop: i > 0 ? '1px solid #D3D1C7' : 'none' }}>
                      {Object.values(row).map((val, j) => (
                        <td key={j} style={{ padding: '8px 12px', color: '#444441' }}>{String(val)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Results modal */}
      {previewOpen && activeQuery && (
        <div className="modal-overlay" onClick={() => setPreviewOpen(false)}>
          <div className="modal" style={{ maxWidth: 800 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">{activeQuery.name}</div>
                <div style={{ fontSize: 12, color: '#888780', marginTop: 2 }}>{activeQuery.recordCount.toLocaleString()} records total</div>
              </div>
              <button className="btn btn-ghost" style={{ height: 28, padding: '0 10px' }} onClick={() => setPreviewOpen(false)}>✕</button>
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: '#7C3AED', background: '#F8F7F4', padding: '10px 14px', borderRadius: 8, marginBottom: 16, wordBreak: 'break-word' }}>
              {activeQuery.soql}
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>{Object.keys(activeQuery.preview[0]).map(col => <th key={col}>{col}</th>)}</tr>
                </thead>
                <tbody>
                  {activeQuery.preview.map((row, i) => (
                    <tr key={i}>{Object.values(row).map((val, j) => <td key={j}>{String(val)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: 16, fontSize: 12, color: '#888780' }}>
              Showing {activeQuery.preview.length} of {activeQuery.recordCount} records. Run query to export full results.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Knowledge tab ────────────────────────────────────────────────────────────

type KnowledgeSource = 'sharepoint' | 'gdrive' | 'nfs' | 'salesforce' | 'slack';

const SOURCES: { id: KnowledgeSource; label: string; icon: string; connected: boolean }[] = [
  { id: 'sharepoint', label: 'SharePoint', icon: '🟦', connected: true },
  { id: 'gdrive',     label: 'Google Drive', icon: '🟡', connected: true },
  { id: 'nfs',        label: 'NFS Share',    icon: '🖥', connected: true },
  { id: 'salesforce', label: 'Salesforce',   icon: '☁️', connected: true },
  { id: 'slack',      label: 'Slack',        icon: '💬', connected: true },
];

function countIndexed(nodes: KnowledgeNode[]): { indexed: number; total: number } {
  let indexed = 0, total = 0;
  for (const n of nodes) {
    if (n.status) { total++; if (n.status === 'indexed') indexed++; }
    if (n.children) { const c = countIndexed(n.children); indexed += c.indexed; total += c.total; }
  }
  return { indexed, total };
}

function KnowledgeTab() {
  const [activeSource, setActiveSource] = useState<KnowledgeSource>('sharepoint');
  const [treeState, setTreeState] = useState<Record<string, NodeStatus>>({});

  const handleToggle = (id: string, current: NodeStatus) => {
    setTreeState(prev => ({
      ...prev,
      [id]: current === 'indexed' ? 'not_indexed' : 'indexing',
    }));
    if (current !== 'indexed') {
      setTimeout(() => setTreeState(prev => ({ ...prev, [id]: 'indexed' })), 1800);
    }
  };

  const patchTree = (nodes: KnowledgeNode[]): KnowledgeNode[] =>
    nodes.map(n => ({
      ...n,
      status: n.status ? (treeState[n.id] ?? n.status) : n.status,
      children: n.children ? patchTree(n.children) : undefined,
    }));

  const treeFor: Record<KnowledgeSource, KnowledgeNode[]> = {
    sharepoint: patchTree(SHAREPOINT_TREE),
    gdrive:     patchTree(GDRIVE_TREE),
    nfs:        patchTree(NFS_TREE),
    slack:      patchTree(SLACK_TREE),
    salesforce: [],
  };

  const stats = activeSource !== 'salesforce' ? countIndexed(treeFor[activeSource]) : null;

  return (
    <div style={{ display: 'flex', height: '100%' }}>
      {/* Source list */}
      <div style={{ width: 200, borderRight: '1px solid #D3D1C7', padding: '16px 12px', flexShrink: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 500, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10, padding: '0 8px' }}>
          Data sources
        </div>
        {SOURCES.map(s => {
          const tree = s.id !== 'salesforce' ? treeFor[s.id as KnowledgeSource] : [];
          const cnt = s.id !== 'salesforce' ? countIndexed(tree) : null;
          return (
            <button
              key={s.id}
              onClick={() => setActiveSource(s.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                padding: '8px 10px', borderRadius: 8, border: 'none',
                background: activeSource === s.id ? '#EDE9FE' : 'transparent',
                cursor: 'pointer', textAlign: 'left', transition: 'background 150ms ease',
                marginBottom: 2, fontFamily: 'var(--font-sans)',
              }}
              onMouseEnter={e => { if (activeSource !== s.id) (e.currentTarget as HTMLButtonElement).style.background = '#F8F7F4'; }}
              onMouseLeave={e => { if (activeSource !== s.id) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
            >
              <span style={{ fontSize: 15 }}>{s.icon}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: activeSource === s.id ? '#7C3AED' : '#1A1A1A', whiteSpace: 'nowrap' }}>{s.label}</div>
                {cnt && <div style={{ fontSize: 11, color: '#888780' }}>{cnt.indexed}/{cnt.total} indexed</div>}
                {s.id === 'salesforce' && <div style={{ fontSize: 11, color: '#888780' }}>{SALESFORCE_QUERIES.length} queries</div>}
              </div>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: s.connected ? '#7C3AED' : '#D3D1C7', flexShrink: 0 }} />
            </button>
          );
        })}

        <div className="divider" />
        <button className="btn btn-ghost btn-full" style={{ height: 32, fontSize: 12 }}>
          + Connect source
        </button>

        {/* Legend */}
        <div style={{ marginTop: 16, padding: '0 4px' }}>
          <div style={{ fontSize: 11, color: '#888780', marginBottom: 8, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Status</div>
          {[
            { color: '#7C3AED', label: 'Indexed' },
            { color: '#D946EF', label: 'Indexing' },
            { color: '#D3D1C7', label: 'Not indexed' },
          ].map(item => (
            <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
              <span style={{ fontSize: 11, color: '#888780' }}>{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tree / content area */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {/* Source header */}
        <div style={{
          padding: '16px 20px', borderBottom: '1px solid #D3D1C7',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: '#fff', position: 'sticky', top: 0, zIndex: 5,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 18 }}>{SOURCES.find(s => s.id === activeSource)?.icon}</span>
            <div>
              <div style={{ fontSize: 15, fontWeight: 500, color: '#1A1A1A' }}>
                {SOURCES.find(s => s.id === activeSource)?.label}
              </div>
              {stats && (
                <div style={{ fontSize: 12, color: '#888780' }}>
                  {stats.indexed} files indexed · {stats.total - stats.indexed} available to import
                </div>
              )}
              {activeSource === 'salesforce' && (
                <div style={{ fontSize: 12, color: '#888780' }}>
                  {SALESFORCE_QUERIES.length} saved queries · {SALESFORCE_QUERIES.reduce((a, q) => a + q.recordCount, 0).toLocaleString()} total records
                </div>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {activeSource !== 'salesforce' && (
              <button className="btn btn-ghost" style={{ height: 32, padding: '0 12px', fontSize: 12 }}>
                Refresh
              </button>
            )}
          </div>
        </div>

        {/* Tree content */}
        <div style={{ padding: '12px 8px' }}>
          {activeSource !== 'salesforce' ? (
            treeFor[activeSource].map(node => (
              <TreeNode key={node.id} node={node} depth={0} onToggleIndex={handleToggle} />
            ))
          ) : (
            <SalesforcePanel />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Intelligence tab ─────────────────────────────────────────────────────────

function IntelligenceTab() {
  const { setCurrentScreen, setCurrentWorkspaceId } = useApp();
  const [filterWorkspace, setFilterWorkspace] = useState('all');
  const [filterSharing, setFilterSharing] = useState('all');
  const [filterType, setFilterType] = useState('all');

  const workspaces = Array.from(new Set(INTELLIGENCE.map(i => i.workspaceId)))
    .map(id => ({ id, name: INTELLIGENCE.find(i => i.workspaceId === id)!.workspaceName }));

  const filtered = INTELLIGENCE
    .filter(i => filterWorkspace === 'all' || i.workspaceId === filterWorkspace)
    .filter(i => filterSharing === 'all' || i.sharing === filterSharing)
    .filter(i => filterType === 'all' || i.type === filterType)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  // Group by workspace
  const grouped: Record<string, Intelligence[]> = {};
  for (const item of filtered) {
    if (!grouped[item.workspaceName]) grouped[item.workspaceName] = [];
    grouped[item.workspaceName].push(item);
  }

  return (
    <div style={{ padding: 24, overflow: 'auto', height: '100%' }}>
      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: 13, color: '#888780', fontWeight: 500 }}>Filter:</span>
        <select className="form-input form-select" style={{ height: 34, fontSize: 13, width: 'auto', paddingRight: 32 }}
          value={filterWorkspace} onChange={e => setFilterWorkspace(e.target.value)}>
          <option value="all">All workspaces</option>
          {workspaces.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select className="form-input form-select" style={{ height: 34, fontSize: 13, width: 'auto', paddingRight: 32 }}
          value={filterSharing} onChange={e => setFilterSharing(e.target.value)}>
          <option value="all">All sharing levels</option>
          <option value="restricted">Restricted</option>
          <option value="team">Team</option>
          <option value="org">Org</option>
        </select>
        <select className="form-input form-select" style={{ height: 34, fontSize: 13, width: 'auto', paddingRight: 32 }}
          value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="all">All types</option>
          {['pdf','xlsx','docx','md','pptx','json'].map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
        </select>
        <span style={{ fontSize: 12, color: '#888780', marginLeft: 4 }}>{filtered.length} artifacts</span>
      </div>

      {filtered.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">🧠</div>
          <div style={{ fontWeight: 500, color: '#444441' }}>No artifacts found</div>
          <p style={{ fontSize: 13, color: '#888780' }}>Artifacts are generated when you save an AI response in a workspace.</p>
        </div>
      )}

      {/* Grouped by workspace */}
      {Object.entries(grouped).map(([wsName, items]) => (
        <div key={wsName} style={{ marginBottom: 28 }}>
          {/* Workspace header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#7C3AED', flexShrink: 0 }} />
            <span style={{ fontSize: 14, fontWeight: 600, color: '#1A1A1A' }}>{wsName}</span>
            <span style={{ fontSize: 12, color: '#888780' }}>{items.length} artifact{items.length !== 1 ? 's' : ''}</span>
            <button
              style={{ marginLeft: 'auto', fontSize: 12, color: '#7C3AED', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
              onClick={() => { setCurrentWorkspaceId(items[0].workspaceId); setCurrentScreen('workspace'); }}
            >
              Open workspace →
            </button>
          </div>

          {/* Artifact rows */}
          <div style={{ border: '1px solid #D3D1C7', borderRadius: 8, overflow: 'hidden' }}>
            {items.map((item, idx) => (
              <IntelligenceRow key={item.id} item={item} last={idx === items.length - 1} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function IntelligenceRow({ item, last }: { item: Intelligence; last: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const sharing = SHARING_BADGE[item.sharing];
  const typeBg = TYPE_BADGE[item.type] || '#F8F7F4';

  return (
    <div style={{ borderBottom: last ? 'none' : '1px solid #D3D1C7' }}>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', cursor: 'pointer', transition: 'background 150ms ease' }}
        onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = '#F8F7F4'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
        onClick={() => setExpanded(e => !e)}
      >
        {/* Type badge */}
        <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999, background: typeBg, color: '#444441', flexShrink: 0 }}>
          {item.type.toUpperCase()}
        </span>

        {/* Name */}
        <span style={{ flex: 1, fontSize: 14, fontWeight: 500, color: '#1A1A1A', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {item.name}
        </span>

        {/* Created by */}
        <span style={{ fontSize: 12, color: '#888780', flexShrink: 0, minWidth: 80 }}>{item.createdBy}</span>

        {/* Date */}
        <span style={{ fontSize: 12, color: '#888780', flexShrink: 0, minWidth: 90 }}>{formatDate(item.createdAt)}</span>

        {/* Sharing */}
        <span style={{ fontSize: 11, fontWeight: 500, padding: '2px 10px', borderRadius: 999, background: sharing.bg, color: sharing.color, flexShrink: 0 }}>
          {sharing.label}
        </span>

        {/* Size */}
        <span style={{ fontSize: 12, color: '#888780', flexShrink: 0, minWidth: 56, textAlign: 'right' }}>{formatBytes(item.sizeBytes)}</span>

        {/* Expand chevron */}
        <span style={{ fontSize: 10, color: '#888780', flexShrink: 0, marginLeft: 4 }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div style={{ padding: '0 16px 16px 16px', borderTop: '1px solid #D3D1C7', background: '#FAFAF9' }}>
          {/* Prompt */}
          <div style={{ marginTop: 12, marginBottom: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 500, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>Source prompt</div>
            <div style={{ fontSize: 13, color: '#444441', background: '#EDE9FE', padding: '10px 14px', borderRadius: 8, lineHeight: 1.5, borderLeft: '3px solid #7C3AED' }}>
              "{item.prompt}"
            </div>
          </div>

          {/* Members with access */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 500, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
              {item.sharing === 'org' ? 'Visible to entire organisation' : `Access (${item.members.length})`}
            </div>
            {item.sharing !== 'org' && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {item.members.map(m => (
                  <span key={m} style={{ fontSize: 12, padding: '3px 10px', borderRadius: 999, background: '#F8F7F4', border: '1px solid #D3D1C7', color: '#444441' }}>
                    {m}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" style={{ height: 30, padding: '0 12px', fontSize: 12 }}>Download</button>
            <button className="btn btn-ghost" style={{ height: 30, padding: '0 12px', fontSize: 12 }}>Push to source</button>
            <button className="btn btn-ghost" style={{ height: 30, padding: '0 12px', fontSize: 12 }}>Use in automation</button>
            <button className="btn btn-ghost" style={{ height: 30, padding: '0 12px', fontSize: 12 }}>Share</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Library screen ──────────────────────────────────────────────────────

export default function S11_Library() {
  const [bucket, setBucket] = useState<'knowledge' | 'intelligence'>('knowledge');

  const knowledgeStats = (() => {
    const all = [...SHAREPOINT_TREE, ...GDRIVE_TREE, ...NFS_TREE, ...SLACK_TREE];
    const c = countIndexed(all);
    return c;
  })();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 48px)', background: '#F8F7F4' }}>
      {/* Page header */}
      <div style={{ background: '#fff', borderBottom: '1px solid #D3D1C7', padding: '0 32px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 20, paddingBottom: 0 }}>
          <div style={{ marginBottom: 0 }}>
            <h1 style={{ fontSize: 22, fontWeight: 500, color: '#7C3AED', marginBottom: 2 }}>Library</h1>
            <p style={{ fontSize: 13, color: '#888780' }}>
              Knowledge from your data sources · Intelligence generated in your workspaces
            </p>
          </div>
        </div>

        {/* Bucket switcher */}
        <div style={{ display: 'flex', gap: 0, marginTop: 16 }}>
          {([
            {
              id: 'knowledge' as const,
              label: 'Knowledge',
              sub: `${knowledgeStats.indexed} files indexed across ${SOURCES.length} sources`,
              icon: '📚',
            },
            {
              id: 'intelligence' as const,
              label: 'Intelligence',
              sub: `${INTELLIGENCE.length} artifacts across ${new Set(INTELLIGENCE.map(i => i.workspaceId)).size} workspaces`,
              icon: '🧠',
            },
          ] as const).map(b => (
            <button
              key={b.id}
              onClick={() => setBucket(b.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '12px 24px 14px',
                border: 'none', background: 'transparent',
                borderBottom: bucket === b.id ? '2px solid #7C3AED' : '2px solid transparent',
                cursor: 'pointer', fontFamily: 'var(--font-sans)',
                transition: 'all 150ms ease',
              }}
            >
              <span style={{ fontSize: 16 }}>{b.icon}</span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: bucket === b.id ? '#7C3AED' : '#444441' }}>{b.label}</div>
                <div style={{ fontSize: 11, color: '#888780' }}>{b.sub}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {bucket === 'knowledge' ? <KnowledgeTab /> : <IntelligenceTab />}
      </div>
    </div>
  );
}
