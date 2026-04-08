import React, { useState } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ScoringBand  = 'high' | 'medium' | 'low';
export type ScoringPhase = 'scoring' | 'partial' | 'final';

export interface SignalValues {
  semantic_similarity: number | null;
  retrieval_rank:      number | null;
  source_coverage:     number | null;
  freshness:           number | null;
  token_log_prob:      number | null;
  answer_grounding:    number | null;  // null until async phase
  consistency_check:   number | null;  // null if not triggered
}

export interface ScoringContext {
  schema_version:    string;
  partial:           boolean;
  composite:         number;
  band:              ScoringBand;
  signals:           SignalValues;
  weights:           SignalValues;
  flags:             string[];
  penalties:         { label: string; amount: number; flag: string }[];
  latency_ms:        { sync: number; async: number | null };
  logprobs_available: boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SIGNAL_META: {
  key: keyof SignalValues;
  label: string;
  async: boolean;
  conditional: boolean;
  floors: { warning: number; critical: number };
  specNote: string;
}[] = [
  { key: 'semantic_similarity', label: 'Semantic similarity', async: false, conditional: false,
    floors: { warning: 0.60, critical: 0.50 },
    specNote: 'Cosine distance query ↔ chunk vector. Normalized by VectorDBAdapter.' },
  { key: 'retrieval_rank',      label: 'Retrieval rank',      async: false, conditional: false,
    floors: { warning: 0.60, critical: 0.40 },
    specNote: 'Best chunk rank + score gap + min score in top-k. Composite rank quality.' },
  { key: 'source_coverage',     label: 'Source coverage',     async: false, conditional: false,
    floors: { warning: 0.30, critical: 0.10 },
    specNote: 'Distinct source docs above 0.60 similarity. Normalised to 0–1.' },
  { key: 'freshness',           label: 'Freshness',           async: false, conditional: false,
    floors: { warning: 0.40, critical: 0.20 },
    specNote: 'Ratio of chunks within domain freshness window (from confidence_weights.yaml).' },
  { key: 'token_log_prob',      label: 'Token log-prob',      async: false, conditional: false,
    floors: { warning: 0.50, critical: 0.30 },
    specNote: 'Normalised from mean(token_logprobs). Formula: clamp((mean + 5.0) / 5.0, 0, 1).' },
  { key: 'answer_grounding',    label: 'Answer grounding',    async: true,  conditional: false,
    floors: { warning: 0.65, critical: 0.50 },
    specNote: 'NLI subprocess: fraction of answer claims traceable to retrieved chunks.' },
  { key: 'consistency_check',   label: 'Consistency',         async: true,  conditional: true,
    floors: { warning: 0.70, critical: 0.50 },
    specNote: 'Agreement across 2–3 LLM samples at temp 0.3. Triggered only if grounding < 0.65.' },
];

const UX_STATE_META: Record<string, {
  label: string; bg: string; border: string; text: string; dot: string;
  copy: string; icon: string;
}> = {
  scoring:   { label: 'Scoring…',          bg: '#F8F7F4', border: '#D3D1C7', text: '#888780', dot: '#888780', copy: '',                                                                         icon: '○' },
  partial:   { label: 'Preliminary',       bg: '#EDE9FE', border: '#7C3AED', text: '#5B21B6', dot: '#7C3AED', copy: 'Async grounding check running. Score may update.',                         icon: '◑' },
  confident: { label: 'Confident',         bg: '#D1FAE5', border: '#059669', text: '#065F46', dot: '#059669', copy: '',                                                                         icon: '●' },
  verify:    { label: 'Verify before acting', bg: '#FEF3C7', border: '#F59E0B', text: '#92400E', dot: '#F59E0B', copy: 'Based on limited sources. Please verify before making decisions.',      icon: '⚠' },
  escalated: { label: 'Escalated to reviewer', bg: '#FEE2E2', border: '#DC2626', text: '#B91C1C', dot: '#DC2626', copy: 'We could not find a confident answer. A specialist will follow up.',  icon: '↑' },
  restricted: { label: 'Content restricted', bg: '#EDE9FE', border: '#7C3AED', text: '#5B21B6', dot: '#7C3AED', copy: 'Some sources for this answer are not available to you.',                icon: '⊘' },
  updating:  { label: 'Score updating',    bg: '#E0F2FE', border: '#0284C7', text: '#0C4A6E', dot: '#0284C7', copy: 'Confidence score is still being calculated. This is a preliminary result.', icon: '↻' },
};

function getUXState(ctx: ScoringContext | null, phase: ScoringPhase): string {
  if (phase === 'scoring') return 'scoring';
  if (!ctx) return 'scoring';
  if (ctx.flags.includes('access_violation')) return 'restricted';
  if (ctx.flags.includes('async_timeout'))    return 'updating';
  if (phase === 'partial')                    return 'partial';
  if (ctx.band === 'low')                     return 'escalated';
  if (ctx.band === 'medium')                  return 'verify';
  return 'confident';
}

function signalColor(value: number | null, floors: { warning: number; critical: number }): string {
  if (value === null)              return '#D3D1C7';
  if (value < floors.critical)     return '#DC2626';
  if (value < floors.warning)      return '#F59E0B';
  return '#059669';
}

function signalBg(value: number | null, floors: { warning: number; critical: number }): string {
  if (value === null)              return '#F8F7F4';
  if (value < floors.critical)     return '#FEE2E2';
  if (value < floors.warning)      return '#FEF3C7';
  return '#D1FAE5';
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  ctx: ScoringContext | null;
  phase: ScoringPhase;
}

export default function ConfidenceScore({ ctx, phase }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [hoveredSignal, setHoveredSignal] = useState<string | null>(null);

  const uxState = getUXState(ctx, phase);
  const uxMeta  = UX_STATE_META[uxState];

  // ── Compute formula values ──────────────────────────────────────────────────
  const signalRows = SIGNAL_META.map(m => {
    const value  = ctx?.signals[m.key] ?? null;
    const weight = ctx?.weights[m.key] ?? 0;
    const contrib = value !== null ? +(value * weight).toFixed(4) : null;
    const color   = signalColor(value, m.floors);
    const bg      = signalBg(value, m.floors);
    const label   = value === null
      ? (m.conditional ? 'not triggered' : phase === 'partial' && m.async ? 'pending…' : 'unavailable')
      : null;
    return { ...m, value, weight, contrib, color, bg, valueLabel: label };
  });

  const activeSignals  = signalRows.filter(r => r.value !== null);
  const activeWeightSum = +(activeSignals.reduce((s, r) => s + r.weight, 0)).toFixed(4);
  const rawWeightedSum  = +(activeSignals.reduce((s, r) => s + (r.contrib ?? 0), 0)).toFixed(4);
  const computedComposite = activeWeightSum > 0 ? +(rawWeightedSum / activeWeightSum).toFixed(4) : 0;

  // Apply penalties to get final
  const totalPenalty = +(ctx?.penalties?.reduce((s, p) => s + p.amount, 0) ?? 0).toFixed(4);
  const postPenalty  = +(computedComposite + totalPenalty).toFixed(4); // amounts are negative

  const displayComposite = ctx ? ctx.composite : 0;
  const pct = Math.round(displayComposite * 100);

  // Colour of the overall progress bar
  const barColor = uxState === 'confident' ? '#059669'
    : uxState === 'verify'    ? '#F59E0B'
    : uxState === 'escalated' ? '#DC2626'
    : uxState === 'restricted'? '#7C3AED'
    : '#888780';

  // ── Render ──────────────────────────────────────────────────────────────────

  if (phase === 'scoring') {
    return (
      <div style={{
        padding: '12px 14px', borderRadius: 10,
        background: '#F8F7F4', border: '1px solid #D3D1C7',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <div style={{ display: 'flex', gap: 4 }}>
          {[0,1,2].map(i => (
            <div key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: '#7C3AED', animation: `pulse 1s ease-in-out ${i * 0.22}s infinite` }} />
          ))}
        </div>
        <span style={{ fontSize: 12, color: '#888780', fontWeight: 500 }}>Scoring…</span>
        <span style={{ fontSize: 10, color: '#B8B5AE', marginLeft: 'auto' }}>schema v{ctx?.schema_version ?? '1.0'}</span>
      </div>
    );
  }

  return (
    <div style={{
      borderRadius: 10, overflow: 'hidden',
      border: `1px solid ${phase === 'partial' ? '#C4B5FD' : uxMeta.border}`,
      background: '#fff',
      boxShadow: phase === 'partial' ? '0 0 0 3px rgba(124,58,237,0.08)' : 'none',
      transition: 'all 400ms ease',
    }}>
      {/* ── Header ── */}
      <div style={{ padding: '12px 14px', background: '#fff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          {/* UX state badge */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            padding: '3px 10px', borderRadius: 999,
            background: uxMeta.bg, border: `1px solid ${uxMeta.border}`,
            fontSize: 11, fontWeight: 700, color: uxMeta.text, flexShrink: 0,
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: '50%', background: uxMeta.dot, flexShrink: 0,
              animation: phase === 'partial' ? 'pulse 1.6s ease-in-out infinite' : 'none',
            }} />
            {uxMeta.label}
          </div>

          {/* Score */}
          <span style={{ fontSize: 20, fontWeight: 800, color: barColor, letterSpacing: '-0.02em' }}>
            {pct}%
          </span>

          {/* Partial indicator */}
          {phase === 'partial' && (
            <span style={{ fontSize: 10, color: '#7C3AED', background: '#EDE9FE', padding: '1px 7px', borderRadius: 999, fontWeight: 600, marginLeft: 'auto' }}>
              partial — grounding pending
            </span>
          )}

          {/* Schema version + latency */}
          <span style={{ fontSize: 10, color: '#B8B5AE', marginLeft: 'auto', whiteSpace: 'nowrap' }}>
            v{ctx?.schema_version} · {ctx?.latency_ms.sync}ms sync
            {ctx?.latency_ms.async != null && ` · ${ctx.latency_ms.async}ms async`}
          </span>
        </div>

        {/* Composite bar */}
        <div style={{ height: 6, borderRadius: 999, background: '#F0EEE9', overflow: 'hidden', marginBottom: 6 }}>
          <div style={{
            width: `${pct}%`, height: '100%', borderRadius: 999,
            background: barColor, transition: 'width 600ms ease, background 400ms ease',
          }} />
        </div>

        {/* Flags row */}
        {ctx && ctx.flags.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
            {ctx.flags.map(f => (
              <span key={f} style={{ fontSize: 10, fontWeight: 600, padding: '1px 7px', borderRadius: 999, background: '#FEE2E2', border: '1px solid #FECACA', color: '#B91C1C', fontFamily: 'var(--font-mono)' }}>
                ⚑ {f}
              </span>
            ))}
          </div>
        )}

        {/* UX copy */}
        {uxMeta.copy && (
          <div style={{ fontSize: 11, color: uxMeta.text, marginTop: 7, lineHeight: 1.45 }}>{uxMeta.copy}</div>
        )}

        {/* Breakdown toggle */}
        <button
          onClick={() => setExpanded(e => !e)}
          style={{
            marginTop: 8, background: 'none', border: '1px solid #E8E6E0', borderRadius: 6,
            padding: '3px 10px', fontSize: 11, color: '#7C3AED', cursor: 'pointer',
            fontFamily: 'var(--font-sans)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4,
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = '#EDE9FE'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
        >
          {expanded ? '▲' : '▼'} {expanded ? 'Hide' : 'Show'} score breakdown
          <span style={{ color: '#B8B5AE', fontWeight: 400, marginLeft: 2 }}>
            · {activeSignals.length} / {SIGNAL_META.length} signals active
          </span>
        </button>
      </div>

      {/* ── Breakdown ── */}
      {expanded && (
        <div style={{ borderTop: '1px solid #F0EEE9', background: '#FAFAF8' }}>

          {/* Signal table */}
          <div style={{ padding: '14px 14px 0' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
              Signal breakdown — weighted composite formula
            </div>

            {/* Column headers */}
            <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr 44px 44px 60px 30px', gap: 4, alignItems: 'center', marginBottom: 4, paddingBottom: 6, borderBottom: '1px solid #E8E6E0' }}>
              {['Signal', '', 'Value', 'Wt', 'Contrib', ''].map((h, i) => (
                <div key={i} style={{ fontSize: 10, fontWeight: 600, color: '#B8B5AE', textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: i >= 2 ? 'right' : 'left' }}>{h}</div>
              ))}
            </div>

            {/* Signal rows */}
            {signalRows.map(row => {
              const isHovered = hoveredSignal === row.key;
              return (
                <div
                  key={row.key}
                  style={{
                    display: 'grid', gridTemplateColumns: '130px 1fr 44px 44px 60px 30px',
                    gap: 4, alignItems: 'center', padding: '5px 6px', borderRadius: 6,
                    background: isHovered ? '#F0EEE9' : 'transparent',
                    transition: 'background 100ms ease', cursor: 'default',
                    marginBottom: 2,
                  }}
                  onMouseEnter={() => setHoveredSignal(row.key)}
                  onMouseLeave={() => setHoveredSignal(null)}
                >
                  {/* Signal name + async tag */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, overflow: 'hidden' }}>
                    <span style={{ fontSize: 12, color: '#1A1A1A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {row.label}
                    </span>
                    {row.async && (
                      <span style={{ fontSize: 9, padding: '0 4px', borderRadius: 3, background: row.value !== null ? '#D1FAE5' : '#F8F7F4', color: row.value !== null ? '#059669' : '#B8B5AE', fontWeight: 600, flexShrink: 0 }}>
                        {row.value !== null ? '✓ async' : 'async'}
                      </span>
                    )}
                  </div>

                  {/* Value bar */}
                  <div style={{ height: 6, borderRadius: 999, background: '#E8E6E0', overflow: 'hidden', position: 'relative' }}>
                    {row.value !== null ? (
                      <div style={{
                        width: `${row.value * 100}%`, height: '100%', borderRadius: 999,
                        background: row.color, transition: 'width 500ms ease',
                      }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', background: 'repeating-linear-gradient(90deg, #E8E6E0 0, #E8E6E0 4px, #F8F7F4 4px, #F8F7F4 8px)' }} />
                    )}
                  </div>

                  {/* Value number */}
                  <div style={{ fontSize: 11, fontWeight: 600, textAlign: 'right', color: row.value !== null ? row.color : '#B8B5AE', fontFamily: 'var(--font-mono)' }}>
                    {row.value !== null ? row.value.toFixed(2) : row.valueLabel}
                  </div>

                  {/* Weight */}
                  <div style={{ fontSize: 11, textAlign: 'right', color: '#888780', fontFamily: 'var(--font-mono)' }}>
                    ×{(row.weight * 100).toFixed(0)}%
                  </div>

                  {/* Contribution */}
                  <div style={{ fontSize: 11, fontWeight: row.contrib !== null ? 600 : 400, textAlign: 'right', color: row.contrib !== null ? '#1A1A1A' : '#B8B5AE', fontFamily: 'var(--font-mono)' }}>
                    {row.contrib !== null ? `=${row.contrib.toFixed(3)}` : '= —'}
                  </div>

                  {/* Health dot */}
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: row.value !== null ? row.color : '#D3D1C7' }} />
                  </div>
                </div>
              );
            })}

            {/* Hovered signal tooltip */}
            {hoveredSignal && (
              <div style={{ margin: '6px 0', padding: '8px 12px', background: '#1A1A1A', borderRadius: 8, fontSize: 11, color: '#A1A1AA', lineHeight: 1.5 }}>
                <span style={{ fontWeight: 600, color: '#fff' }}>
                  {SIGNAL_META.find(m => m.key === hoveredSignal)?.label}
                </span>
                <span style={{ marginLeft: 8 }}>
                  {SIGNAL_META.find(m => m.key === hoveredSignal)?.specNote}
                </span>
              </div>
            )}
          </div>

          {/* Formula computation */}
          <div style={{ margin: '10px 14px', padding: '12px 14px', background: '#fff', borderRadius: 8, border: '1px solid #E8E6E0' }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: '#888780', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
              Composite computation
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {/* Weighted sum */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, color: '#888780', minWidth: 120 }}>Raw weighted sum</span>
                <span style={{ fontSize: 11, color: '#B8B5AE', fontFamily: 'var(--font-mono)' }}>
                  {activeSignals.map((r, i) => (
                    <span key={r.key}>
                      {i > 0 && <span style={{ color: '#888780' }}> + </span>}
                      <span style={{ color: r.color }}>{r.contrib?.toFixed(3)}</span>
                    </span>
                  ))}
                </span>
                <span style={{ fontSize: 11, color: '#444441', fontWeight: 600, fontFamily: 'var(--font-mono)' }}>
                  = {rawWeightedSum.toFixed(4)}
                </span>
              </div>

              {/* Active weight sum */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, color: '#888780', minWidth: 120 }}>Active weight sum</span>
                <span style={{ fontSize: 11, color: '#444441', fontFamily: 'var(--font-mono)' }}>
                  {activeSignals.map((r, i) => (
                    <span key={r.key}>
                      {i > 0 && <span style={{ color: '#B8B5AE' }}>+</span>}
                      {(r.weight * 100).toFixed(0)}%
                    </span>
                  ))}
                  {' = '}{(activeWeightSum * 100).toFixed(0)}%
                </span>
                {activeWeightSum < 1.0 && (
                  <span style={{ fontSize: 10, color: '#F59E0B', background: '#FEF3C7', padding: '1px 6px', borderRadius: 999, fontWeight: 600 }}>
                    {((1 - activeWeightSum) * 100).toFixed(0)}% excluded
                  </span>
                )}
              </div>

              {/* Division */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingTop: 6, borderTop: '1px dashed #E8E6E0' }}>
                <span style={{ fontSize: 11, color: '#888780', minWidth: 120 }}>Normalised composite</span>
                <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: '#1A1A1A' }}>
                  {rawWeightedSum.toFixed(4)} ÷ {activeWeightSum.toFixed(2)}
                  <span style={{ color: '#7C3AED', fontWeight: 700 }}> = {computedComposite.toFixed(4)}</span>
                </span>
              </div>

              {/* Penalties */}
              {ctx && ctx.penalties.length > 0 && (
                <div style={{ paddingTop: 6, borderTop: '1px dashed #E8E6E0' }}>
                  <div style={{ fontSize: 10, fontWeight: 600, color: '#B91C1C', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>Penalties applied</div>
                  {ctx.penalties.map((p, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                      <span style={{ fontSize: 11, color: '#B91C1C', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                        {p.amount >= 0 ? '+' : ''}{p.amount.toFixed(2)}
                      </span>
                      <span style={{ fontSize: 11, color: '#444441' }}>{p.label}</span>
                      <span style={{ fontSize: 10, color: '#B91C1C', background: '#FEE2E2', padding: '0 5px', borderRadius: 3, fontFamily: 'var(--font-mono)' }}>{p.flag}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingTop: 4 }}>
                    <span style={{ fontSize: 11, color: '#888780', minWidth: 120 }}>After penalties</span>
                    <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: '#1A1A1A', fontWeight: 700 }}>
                      {computedComposite.toFixed(4)} {totalPenalty !== 0 ? `${totalPenalty >= 0 ? '+' : ''}${totalPenalty.toFixed(2)}` : ''}
                      <span style={{ color: barColor }}> = {postPenalty.toFixed(4)}</span>
                    </span>
                  </div>
                </div>
              )}

              {/* No penalties */}
              {ctx && ctx.penalties.length === 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 11, color: '#888780', minWidth: 120 }}>Penalties</span>
                  <span style={{ fontSize: 11, color: '#059669' }}>✓ none applied</span>
                </div>
              )}

              {/* Final band */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, paddingTop: 6, borderTop: '1px dashed #E8E6E0' }}>
                <span style={{ fontSize: 11, color: '#888780', minWidth: 120 }}>Band classification</span>
                <span style={{ fontSize: 11, color: '#444441' }}>
                  0.70–1.00 → <strong style={{ color: '#059669' }}>high</strong>
                  {'  '}0.40–0.69 → <strong style={{ color: '#F59E0B' }}>medium</strong>
                  {'  '}0.00–0.39 → <strong style={{ color: '#DC2626' }}>low</strong>
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 11, color: '#888780', minWidth: 120 }}>Final</span>
                <span style={{ fontSize: 13, fontWeight: 800, color: barColor, fontFamily: 'var(--font-mono)' }}>
                  {(displayComposite * 100).toFixed(1)}% → {ctx?.band.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          {/* Signal health legend */}
          <div style={{ padding: '8px 14px 12px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 10, color: '#B8B5AE', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Signal health</span>
            {[
              { dot: '#059669', label: 'Above warning threshold' },
              { dot: '#F59E0B', label: 'Between thresholds' },
              { dot: '#DC2626', label: 'Below critical floor' },
              { dot: '#D3D1C7', label: 'Not available / excluded' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: item.dot }} />
                <span style={{ fontSize: 10, color: '#888780' }}>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
