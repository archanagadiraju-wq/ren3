import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { WORKFLOWS, WORKFLOW_RUNS, RUN_STEPS } from '../data/mock';

type RunStatus = 'success' | 'partial' | 'failed' | 'idle';

function StatusIcon({ status }: { status: RunStatus }) {
  if (status === 'success') return <span style={{ color: 'var(--teal)', fontWeight: 600 }}>✓</span>;
  if (status === 'partial') return <span style={{ color: 'var(--amber-text)', fontWeight: 600 }}>⚠</span>;
  if (status === 'failed') return <span style={{ color: '#B91C1C', fontWeight: 600 }}>✗</span>;
  return <span style={{ color: 'var(--neutral-400)' }}>○</span>;
}

function StatusBadge({ status }: { status: RunStatus }) {
  const map = {
    success: 'badge-success',
    partial: 'badge-amber',
    failed: 'badge-error',
    idle: 'badge-neutral',
  };
  const labels = { success: 'Success', partial: 'Partial', failed: 'Failed', idle: 'Idle' };
  return <span className={`badge ${map[status]}`}>{labels[status]}</span>;
}

function WorkflowStatusBadge({ status }: { status: string }) {
  if (status === 'Active') return <span className="badge badge-teal">{status}</span>;
  if (status === 'Paused') return <span className="badge badge-amber">{status}</span>;
  return <span className="badge badge-neutral">{status}</span>;
}

export default function S09_WorkflowMonitor() {
  const { setCurrentScreen } = useApp();
  const [selectedWorkflowId, setSelectedWorkflowId] = useState('wf-1');
  const [selectedRunId, setSelectedRunId] = useState<string | null>('run-1');
  const [expandedStepId, setExpandedStepId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const filteredWorkflows = WORKFLOWS.filter(wf =>
    wf.name.toLowerCase().includes(search.toLowerCase())
  );

  const selectedRun = WORKFLOW_RUNS.find(r => r.id === selectedRunId);

  const stepDotColor = (status: string) => {
    if (status === 'success') return '#10B981';
    if (status === 'error') return '#EF4444';
    return 'var(--neutral-400)';
  };

  return (
    <div style={{ display: 'flex', flex: 1, height: 'calc(100vh - 52px)', overflow: 'hidden' }}>
      {/* Left: workflow list */}
      <div style={{
        width: 240,
        borderRight: 'var(--border-card)',
        background: 'var(--white)',
        overflow: 'auto',
        padding: '16px',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--neutral-900)' }}>Workflows</div>
          <button
            className="btn btn-primary"
            style={{ height: 28, padding: '0 10px', fontSize: 12 }}
            onClick={() => setCurrentScreen('builder')}
          >
            + New
          </button>
        </div>

        <input
          className="form-input w-full"
          placeholder="Search…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ marginBottom: 12, height: 36 }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {filteredWorkflows.map(wf => (
            <div
              key={wf.id}
              onClick={() => setSelectedWorkflowId(wf.id)}
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-card)',
                cursor: 'pointer',
                background: selectedWorkflowId === wf.id ? 'var(--teal-light)' : 'transparent',
                border: selectedWorkflowId === wf.id ? '1px solid var(--teal)' : '1px solid transparent',
                transition: 'all var(--transition)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--neutral-900)' }}>{wf.name}</span>
                <WorkflowStatusBadge status={wf.status} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <StatusIcon status={wf.lastRunStatus as RunStatus} />
                <span className="text-muted">{wf.lastRun}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Centre: run list */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--neutral-50)' }}>
        {/* Header */}
        <div style={{
          padding: '16px 24px',
          borderBottom: 'var(--border-card)',
          background: 'var(--white)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 500, color: 'var(--neutral-900)' }}>
              {WORKFLOWS.find(w => w.id === selectedWorkflowId)?.name}
            </div>
            <div className="text-muted">Run history</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-ghost"
              style={{ fontSize: 12 }}
              onClick={() => setCurrentScreen('builder')}
            >
              Edit workflow
            </button>
            <button className="btn btn-secondary" style={{ fontSize: 12 }}>
              ▶ Run now
            </button>
          </div>
        </div>

        {/* Runs table */}
        <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
          {/* Summary cards */}
          <div className="grid-3" style={{ marginBottom: 20, gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {[
              { label: 'Total runs', value: '47', color: 'var(--neutral-900)' },
              { label: 'Success rate', value: '94%', color: 'var(--teal)' },
              { label: 'Avg duration', value: '2m 02s', color: 'var(--neutral-600)' },
              { label: 'Last run', value: '2h ago', color: 'var(--neutral-600)' },
            ].map(stat => (
              <div key={stat.label} className="card" style={{ padding: 16, textAlign: 'center' }}>
                <div style={{ fontSize: 22, fontWeight: 600, color: stat.color }}>{stat.value}</div>
                <div className="text-muted" style={{ marginTop: 4 }}>{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Run</th>
                    <th>Trigger</th>
                    <th>Status</th>
                    <th>Duration</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {WORKFLOW_RUNS.map(run => (
                    <tr
                      key={run.id}
                      onClick={() => setSelectedRunId(run.id)}
                      style={{
                        background: selectedRunId === run.id ? 'var(--teal-light)' : undefined,
                      }}
                    >
                      <td>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, color: 'var(--neutral-900)' }}>
                          {run.runNum}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${run.trigger === 'Manual' ? 'badge-purple' : 'badge-neutral'}`} style={{ fontSize: 11 }}>
                          {run.trigger}
                        </span>
                      </td>
                      <td><StatusBadge status={run.status as RunStatus} /></td>
                      <td>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>{run.duration}</span>
                      </td>
                      <td>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--neutral-400)' }}>{run.ts}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Right: run detail */}
      <div style={{
        width: 360,
        borderLeft: 'var(--border-card)',
        background: 'var(--white)',
        overflow: 'auto',
        padding: 20,
        flexShrink: 0,
      }}>
        {selectedRun ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--neutral-900)', fontFamily: 'var(--font-mono)' }}>
                  Run {selectedRun.runNum}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <StatusBadge status={selectedRun.status as RunStatus} />
                  <span className="text-muted">{selectedRun.duration}</span>
                </div>
              </div>
              <span style={{ fontSize: 11, color: 'var(--neutral-400)', fontFamily: 'var(--font-mono)' }}>
                {selectedRun.ts}
              </span>
            </div>

            {selectedRun.status === 'failed' && (
              <div style={{
                padding: 12, background: '#FEE2E2', borderRadius: 'var(--radius-card)',
                marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <div style={{ fontSize: 13, color: '#B91C1C', fontWeight: 500 }}>
                  Run failed — Email Delivery step
                </div>
                <button
                  className="btn btn-ghost"
                  style={{ fontSize: 11, height: 26, padding: '0 8px', color: '#B91C1C', borderColor: '#FECACA' }}
                  onClick={() => setCurrentScreen('builder')}
                >
                  View in builder →
                </button>
              </div>
            )}

            <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--neutral-400)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
              Steps
            </div>

            <div className="step-timeline">
              {RUN_STEPS.map((step, i) => (
                <div key={step.id} className="step-item" style={{ borderBottom: i < RUN_STEPS.length - 1 ? 'var(--border-card)' : 'none' }}>
                  <div className="step-indicator">
                    <div className="step-dot" style={{ background: stepDotColor(step.status) }} />
                    {i < RUN_STEPS.length - 1 && <div className="step-line" style={{ minHeight: 20 }} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--neutral-900)' }}>{step.name}</span>
                        {step.type === 'ai' && <span className="ai-badge">AI</span>}
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--neutral-400)', fontFamily: 'var(--font-mono)', flexShrink: 0, marginLeft: 8 }}>
                        {step.duration}
                      </span>
                    </div>

                    <div className="tool-pill" style={{ fontSize: 11, marginBottom: 6 }}>{step.tool}</div>

                    {step.type === 'ai' && step.confidence && (
                      <div style={{ marginBottom: 6 }}>
                        <div style={{ height: 3, background: 'var(--neutral-200)', borderRadius: 2, overflow: 'hidden' }}>
                          <div style={{
                            height: '100%', width: `${step.confidence * 100}%`,
                            background: step.confidence >= 0.75 ? 'var(--teal)' : 'var(--amber-text)',
                            borderRadius: 2,
                          }} />
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--neutral-400)', marginTop: 2 }}>
                          {Math.round(step.confidence * 100)}% confidence
                        </div>
                      </div>
                    )}

                    <button
                      onClick={() => setExpandedStepId(expandedStepId === step.id ? null : step.id)}
                      style={{
                        fontSize: 11, color: 'var(--neutral-400)', background: 'none',
                        border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'var(--font-sans)',
                        display: 'flex', alignItems: 'center', gap: 4,
                      }}
                    >
                      {expandedStepId === step.id ? '▾' : '▸'} {expandedStepId === step.id ? 'Hide' : 'Show'} details
                    </button>

                    {expandedStepId === step.id && (
                      <div style={{ marginTop: 8 }}>
                        {step.input && (
                          <div style={{ marginBottom: 6 }}>
                            <div style={{ fontSize: 10, fontWeight: 500, color: 'var(--neutral-400)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 3 }}>Input</div>
                            <div style={{
                              fontSize: 11, fontFamily: 'var(--font-mono)', padding: '6px 8px',
                              background: 'var(--neutral-50)', borderRadius: 4, color: 'var(--neutral-600)',
                              wordBreak: 'break-all',
                            }}>
                              {step.input}
                            </div>
                          </div>
                        )}
                        <div>
                          <div style={{ fontSize: 10, fontWeight: 500, color: 'var(--neutral-400)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 3 }}>Output</div>
                          <div style={{
                            fontSize: 11, fontFamily: 'var(--font-mono)', padding: '6px 8px',
                            background: 'var(--teal-light)', borderRadius: 4, color: 'var(--teal)',
                          }}>
                            {step.output}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div>Select a run to see step details</div>
          </div>
        )}
      </div>
    </div>
  );
}
