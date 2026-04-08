import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import type { Screen } from '../contexts/AppContext';

type FlowId = 'A' | 'B' | 'C' | 'D';

const FLOWS: {
  id: FlowId;
  label: string;
  screens: { label: string; screen: Screen }[];
}[] = [
  {
    id: 'A',
    label: 'Flow A: Onboarding',
    screens: [
      { label: 'Invite', screen: 'invite' },
      { label: 'SSO Login', screen: 'sso' },
      { label: 'Dashboard', screen: 'dashboard' },
      { label: 'Workspace', screen: 'workspace' },
    ],
  },
  {
    id: 'B',
    label: 'Flow B: Daily work',
    screens: [
      { label: 'Dashboard', screen: 'dashboard' },
      { label: 'Workspace', screen: 'workspace' },
      { label: 'Artifact', screen: 'artifact' },
    ],
  },
  {
    id: 'C',
    label: 'Flow C: Automation',
    screens: [
      { label: 'Builder', screen: 'builder' },
      { label: 'Monitor', screen: 'monitor' },
    ],
  },
  {
    id: 'D',
    label: 'Flow D: Admin',
    screens: [
      { label: 'Admin', screen: 'admin' },
    ],
  },
];

export default function FlowRouter() {
  const { currentScreen, setCurrentScreen } = useApp();
  const [activeFlow, setActiveFlow] = useState<FlowId>('A');
  const [expanded, setExpanded] = useState(false);

  const currentFlow = FLOWS.find(f => f.id === activeFlow)!;

  return (
    <div style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 300,
      background: 'var(--bg-surface)',
      borderTop: '1px solid rgba(255,255,255,0.1)',
    }}>
      {/* Expanded flow steps */}
      {expanded && (
        <div style={{
          padding: '12px 20px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          gap: 6,
          alignItems: 'center',
          flexWrap: 'wrap',
        }}>
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.05em', marginRight: 4 }}>
            {currentFlow.label}
          </span>
          {currentFlow.screens.map((step, i) => (
            <React.Fragment key={step.screen}>
              {i > 0 && <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12 }}>→</span>}
              <button
                onClick={() => setCurrentScreen(step.screen)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-pill)',
                  border: 'none',
                  background: currentScreen === step.screen
                    ? 'var(--teal)'
                    : 'rgba(255,255,255,0.1)',
                  color: currentScreen === step.screen ? 'var(--white)' : 'rgba(255,255,255,0.7)',
                  fontSize: 12,
                  fontFamily: 'var(--font-sans)',
                  cursor: 'pointer',
                  transition: 'all var(--transition)',
                  fontWeight: currentScreen === step.screen ? 500 : 400,
                }}
              >
                {step.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Main bar */}
      <div style={{
        height: 48,
        display: 'flex',
        alignItems: 'center',
        padding: '0 20px',
        gap: 8,
      }}>
        {/* Toggle */}
        <button
          onClick={() => setExpanded(!expanded)}
          style={{
            fontSize: 11,
            color: 'rgba(255,255,255,0.5)',
            background: 'none',
            border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: 4,
            padding: '3px 8px',
            cursor: 'pointer',
            fontFamily: 'var(--font-sans)',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          {expanded ? '▾' : '▸'} Demo flows
        </button>

        <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: 14 }}>|</span>

        {/* Flow selector */}
        {FLOWS.map(flow => (
          <button
            key={flow.id}
            onClick={() => {
              setActiveFlow(flow.id);
              setCurrentScreen(flow.screens[0].screen);
            }}
            style={{
              padding: '5px 12px',
              borderRadius: 'var(--radius-pill)',
              border: 'none',
              background: activeFlow === flow.id ? 'var(--teal)' : 'rgba(255,255,255,0.08)',
              color: activeFlow === flow.id ? 'var(--white)' : 'rgba(255,255,255,0.6)',
              fontSize: 12,
              fontFamily: 'var(--font-sans)',
              cursor: 'pointer',
              transition: 'all var(--transition)',
              fontWeight: activeFlow === flow.id ? 500 : 400,
            }}
          >
            {flow.label}
          </button>
        ))}

        <div style={{ flex: 1 }} />

        {/* Current screen indicator */}
        <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>
          Current: <span style={{ color: 'var(--teal)', fontWeight: 500 }}>{currentScreen}</span>
        </span>

        {/* All screens quick nav */}
        <div style={{ display: 'flex', gap: 4 }}>
          {([
            { s: 'invite' as Screen, label: 'Invite' },
            { s: 'sso' as Screen, label: 'SSO' },
            { s: 'dashboard' as Screen, label: 'Dashboard' },
            { s: 'workspace' as Screen, label: 'Workspace' },
            { s: 'artifact' as Screen, label: 'Artifact' },
            { s: 'builder' as Screen, label: 'Builder' },
            { s: 'monitor' as Screen, label: 'Monitor' },
            { s: 'admin' as Screen, label: 'Admin' },
          ]).map(item => (
            <button
              key={item.s}
              onClick={() => setCurrentScreen(item.s)}
              title={item.label}
              style={{
                width: 28,
                height: 28,
                borderRadius: 4,
                border: 'none',
                background: currentScreen === item.s ? 'var(--teal)' : 'rgba(255,255,255,0.08)',
                color: currentScreen === item.s ? 'var(--white)' : 'rgba(255,255,255,0.5)',
                fontSize: 10,
                fontFamily: 'var(--font-sans)',
                cursor: 'pointer',
                transition: 'all var(--transition)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 500,
              }}
            >
              {item.label.slice(0, 2)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
