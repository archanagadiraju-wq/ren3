import React, { useState } from 'react';
import { MOCK_FILES } from '../data/mock';

interface SourcePickerProps {
  onClose: () => void;
  onComplete: (fileIds: string[]) => void;
}

type FileItem = typeof MOCK_FILES[0] & { checked: boolean };

const SOURCES = [
  { id: 'sharepoint', name: 'SharePoint', icon: '📁', color: '#038387', connected: true },
  { id: 'jira', name: 'Jira', icon: '🔷', color: '#0052CC', connected: true },
  { id: 'salesforce', name: 'Salesforce', icon: '☁', color: '#00A1E0', connected: false },
  { id: 'onedrive', name: 'OneDrive', icon: '💾', color: '#0078D4', connected: false },
];

function formatBytes(bytes: number): string {
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function getFileIcon(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  const icons: Record<string, string> = {
    docx: '📄', doc: '📄', pdf: '📕', xlsx: '📊',
    xls: '📊', pptx: '📊', md: '📝', figma: '🎨',
  };
  return icons[ext || ''] || '📎';
}

export default function S05_SourcePicker({ onClose, onComplete }: SourcePickerProps) {
  const [step, setStep] = useState(1);
  const [selectedSource, setSelectedSource] = useState<string | null>(null);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [connectedSources, setConnectedSources] = useState<Set<string>>(new Set(['sharepoint', 'jira']));
  const [files, setFiles] = useState<FileItem[]>(MOCK_FILES.map(f => ({ ...f, checked: false })));
  const [search, setSearch] = useState('');
  const [progress, setProgress] = useState(0);
  const [ingesting, setIngesting] = useState(false);
  const [done, setDone] = useState(false);

  const filteredFiles = files.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    f.path.toLowerCase().includes(search.toLowerCase())
  );
  const selectedFiles = files.filter(f => f.checked);
  const allChecked = filteredFiles.length > 0 && filteredFiles.every(f => f.checked);

  const handleSourceClick = (sourceId: string) => {
    if (connectedSources.has(sourceId)) {
      setSelectedSource(sourceId);
      setStep(2);
    } else {
      setConnectingId(sourceId);
      setTimeout(() => {
        setConnectedSources(prev => new Set([...prev, sourceId]));
        setConnectingId(null);
        setSelectedSource(sourceId);
        setStep(2);
      }, 1500);
    }
  };

  const toggleFile = (id: string) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, checked: !f.checked } : f));
  };

  const toggleAll = () => {
    const newState = !allChecked;
    setFiles(prev => prev.map(f => {
      const isFiltered = f.name.toLowerCase().includes(search.toLowerCase()) ||
        f.path.toLowerCase().includes(search.toLowerCase());
      return isFiltered ? { ...f, checked: newState } : f;
    }));
  };

  const handleIngest = () => {
    setIngesting(true);
    let p = 0;
    const interval = setInterval(() => {
      p += Math.random() * 15 + 5;
      if (p >= 100) {
        p = 100;
        clearInterval(interval);
        setProgress(100);
        setTimeout(() => {
          setDone(true);
          setTimeout(() => {
            onComplete(selectedFiles.map(f => f.id));
          }, 1500);
        }, 300);
      }
      setProgress(Math.min(p, 100));
    }, 180);
  };

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" style={{ maxWidth: 640 }}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <div className="modal-title">Connect data source</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              {[1, 2, 3].map(s => (
                <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{
                    width: 22, height: 22, borderRadius: '50%',
                    background: step >= s ? 'var(--teal)' : 'var(--neutral-200)',
                    color: step >= s ? 'var(--white)' : 'var(--neutral-400)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 600,
                  }}>{s}</div>
                  <span style={{ fontSize: 12, color: step === s ? 'var(--teal)' : 'var(--neutral-400)', fontWeight: step === s ? 500 : 400 }}>
                    {['Select source', 'Choose files', 'Confirm'][s - 1]}
                  </span>
                  {s < 3 && <span style={{ color: 'var(--neutral-200)', fontSize: 12 }}>›</span>}
                </div>
              ))}
            </div>
          </div>
          <button onClick={onClose} style={{
            width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: 'var(--border-card)', borderRadius: 6, background: 'transparent',
            cursor: 'pointer', color: 'var(--neutral-400)', fontSize: 16,
          }}>×</button>
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <div>
            <p className="text-body" style={{ marginBottom: 20 }}>
              Choose a data source to connect to this workspace.
            </p>
            <div className="grid-2">
              {SOURCES.map(src => {
                const isConnected = connectedSources.has(src.id);
                const isConnecting = connectingId === src.id;
                return (
                  <div
                    key={src.id}
                    onClick={() => !isConnecting && handleSourceClick(src.id)}
                    style={{
                      border: 'var(--border-card)',
                      borderRadius: 'var(--radius-card)',
                      padding: 20,
                      cursor: isConnecting ? 'wait' : 'pointer',
                      transition: 'all var(--transition)',
                      background: 'var(--white)',
                    }}
                    onMouseEnter={e => { if (!isConnecting) (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--teal)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--neutral-200)'; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                      <span style={{ fontSize: 28 }}>{src.icon}</span>
                      {isConnected ? (
                        <span className="badge badge-teal" style={{ fontSize: 11 }}>
                          <span className="dot dot-teal" style={{ width: 6, height: 6 }} />
                          Connected
                        </span>
                      ) : isConnecting ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className="loading-spinner" style={{ width: 14, height: 14 }} />
                          <span style={{ fontSize: 11, color: 'var(--neutral-400)' }}>Connecting…</span>
                        </div>
                      ) : (
                        <span className="badge badge-neutral" style={{ fontSize: 11 }}>Connect</span>
                      )}
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--neutral-900)' }}>{src.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--neutral-400)', marginTop: 4 }}>
                      {isConnected ? 'Click to browse files' : 'OAuth 2.0 required'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div>
            <div className="breadcrumb" style={{ marginBottom: 16 }}>
              <span>{SOURCES.find(s => s.id === selectedSource)?.icon}</span>
              <span>{SOURCES.find(s => s.id === selectedSource)?.name}</span>
              <span className="breadcrumb-sep">/</span>
              <span>Shared Documents</span>
            </div>

            {/* Search + select all */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <input
                className="form-input"
                style={{ flex: 1 }}
                placeholder="Search files…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <button
                className="btn btn-ghost"
                onClick={toggleAll}
                style={{ whiteSpace: 'nowrap' }}
              >
                {allChecked ? 'Deselect all' : 'Select all'}
              </button>
            </div>

            {selectedFiles.length > 0 && (
              <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="badge badge-teal">{selectedFiles.length} selected</span>
                <span className="text-muted">
                  {formatBytes(selectedFiles.reduce((sum, f) => sum + f.sizeBytes, 0))} total
                </span>
              </div>
            )}

            {/* File list */}
            <div className="file-tree" style={{ maxHeight: 320, overflowY: 'auto', marginBottom: 20 }}>
              {filteredFiles.map(file => (
                <div
                  key={file.id}
                  className={`file-item ${file.checked ? 'checked' : ''}`}
                  onClick={() => toggleFile(file.id)}
                >
                  <input
                    type="checkbox"
                    checked={file.checked}
                    onChange={() => toggleFile(file.id)}
                    onClick={e => e.stopPropagation()}
                  />
                  <span className="file-icon">{getFileIcon(file.name)}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="file-name" style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {file.name}
                    </div>
                    <div className="text-muted">{file.path}</div>
                  </div>
                  <span className="file-size">{formatBytes(file.sizeBytes)}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="btn btn-ghost" onClick={() => setStep(1)}>← Back</button>
              <button
                className="btn btn-primary"
                onClick={() => setStep(3)}
                disabled={selectedFiles.length === 0}
              >
                Continue → ({selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''})
              </button>
            </div>
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <div>
            {done ? (
              <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
                <div style={{ fontSize: 17, fontWeight: 500, color: 'var(--teal)', marginBottom: 8 }}>
                  {selectedFiles.length} files indexed
                </div>
                <div style={{ fontSize: 14, color: 'var(--neutral-400)' }}>
                  Your workspace is ready. Ask ReN3 AI anything about your data.
                </div>
              </div>
            ) : (
              <>
                <div className="card" style={{ marginBottom: 20, background: 'var(--teal-light)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                    <span style={{ fontSize: 24 }}>{SOURCES.find(s => s.id === selectedSource)?.icon}</span>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--neutral-900)' }}>
                        {selectedFiles.length} file{selectedFiles.length !== 1 ? 's' : ''} selected from {SOURCES.find(s => s.id === selectedSource)?.name}
                      </div>
                      <div className="text-muted">
                        {formatBytes(selectedFiles.reduce((sum, f) => sum + f.sizeBytes, 0))} total
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selectedFiles.slice(0, 5).map(f => (
                      <span key={f.id} style={{ fontSize: 12, background: 'var(--white)', padding: '3px 8px', borderRadius: 'var(--radius-pill)', color: 'var(--neutral-600)' }}>
                        {getFileIcon(f.name)} {f.name}
                      </span>
                    ))}
                    {selectedFiles.length > 5 && (
                      <span style={{ fontSize: 12, color: 'var(--neutral-400)' }}>+{selectedFiles.length - 5} more</span>
                    )}
                  </div>
                </div>

                {ingesting && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontSize: 13, color: 'var(--neutral-600)' }}>Indexing files…</span>
                      <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--teal)' }}>{Math.round(progress)}%</span>
                    </div>
                    <div className="progress-bar-track">
                      <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--neutral-400)', marginTop: 8 }}>
                      Processing {selectedFiles[Math.floor((progress / 100) * (selectedFiles.length - 1))]?.name || selectedFiles[0]?.name}…
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button className="btn btn-ghost" onClick={() => setStep(2)} disabled={ingesting}>
                    ← Back
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={handleIngest}
                    disabled={ingesting}
                  >
                    {ingesting ? (
                      <>
                        <span className="loading-spinner" />
                        Indexing…
                      </>
                    ) : 'Start ingestion'}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
