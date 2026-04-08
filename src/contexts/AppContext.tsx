import React, { createContext, useContext, useState, useCallback } from 'react';
import { PERSONAS } from '../data/mock';

export type Screen =
  | 'invite'
  | 'sso'
  | 'dashboard'
  | 'workspace'
  | 'artifact'
  | 'builder'
  | 'monitor'
  | 'admin'
  | 'library';

interface Persona {
  id: string;
  name: string;
  email: string;
  role: string;
  initials: string;
}

interface AppContextType {
  currentPersona: Persona;
  setPersona: (id: string) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  currentWorkspaceId: string;
  setCurrentWorkspaceId: (id: string) => void;
  currentScreen: Screen;
  setCurrentScreen: (screen: Screen) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentPersona, setCurrentPersonaState] = useState<Persona>(PERSONAS[2]); // Jordan Lee default
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string>('ws-1');
  const [currentScreen, setCurrentScreen] = useState<Screen>('invite');

  const setPersona = useCallback((id: string) => {
    const persona = PERSONAS.find(p => p.id === id);
    if (persona) {
      setCurrentPersonaState(persona);
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  return (
    <AppContext.Provider value={{
      currentPersona,
      setPersona,
      toastMessage,
      showToast,
      currentWorkspaceId,
      setCurrentWorkspaceId,
      currentScreen,
      setCurrentScreen,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export function PersonaSwitcher() {
  const { currentPersona, setPersona } = useApp();
  const [open, setOpen] = useState(false);

  const roleColors: Record<string, string> = {
    TENANT_ADMIN: 'badge-teal',
    WORKSPACE_ADMIN: 'badge-purple',
    WORKSPACE_USER: 'badge-neutral',
  };

  const roleLabels: Record<string, string> = {
    TENANT_ADMIN: 'Tenant Admin',
    WORKSPACE_ADMIN: 'WS Admin',
    WORKSPACE_USER: 'WS User',
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 12px',
          background: 'var(--neutral-50)',
          border: '1px solid var(--neutral-200)',
          borderRadius: 'var(--radius-card)',
          cursor: 'pointer',
          fontFamily: 'var(--font-sans)',
          fontSize: 13,
          color: 'var(--neutral-600)',
          transition: 'all var(--transition)',
        }}
      >
        <div className="avatar avatar-sm" style={{ fontSize: 11, background: 'var(--teal-light)', color: 'var(--teal)' }}>
          {currentPersona.initials}
        </div>
        <div style={{ textAlign: 'left' }}>
          <div style={{ fontWeight: 500, fontSize: 13, color: 'var(--neutral-900)' }}>{currentPersona.name}</div>
        </div>
        <span className={`badge ${roleColors[currentPersona.role] || 'badge-neutral'}`} style={{ fontSize: 11 }}>
          {roleLabels[currentPersona.role] || currentPersona.role}
        </span>
        <span style={{ color: 'var(--neutral-400)', fontSize: 10 }}>▼</span>
      </button>

      {open && (
        <div style={{
          position: 'absolute',
          top: '100%',
          right: 0,
          marginTop: 4,
          background: 'var(--white)',
          border: 'var(--border-card)',
          borderRadius: 'var(--radius-card)',
          padding: '8px',
          minWidth: 240,
          zIndex: 999,
        }}>
          <div style={{ fontSize: 11, color: 'var(--neutral-400)', padding: '4px 8px 8px', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 500 }}>
            Switch demo persona
          </div>
          {PERSONAS.map(p => (
            <button
              key={p.id}
              onClick={() => { setPersona(p.id); setOpen(false); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                padding: '8px',
                border: 'none',
                background: p.id === currentPersona.id ? 'var(--teal-light)' : 'transparent',
                borderRadius: 6,
                cursor: 'pointer',
                fontFamily: 'var(--font-sans)',
                color: 'var(--neutral-600)',
                textAlign: 'left',
                transition: 'background var(--transition)',
              }}
            >
              <div className="avatar avatar-sm" style={{ fontSize: 11 }}>{p.initials}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--neutral-900)' }}>{p.name}</div>
                <div style={{ fontSize: 11, color: 'var(--neutral-400)' }}>{p.email}</div>
              </div>
              <span className={`badge ${roleColors[p.role] || 'badge-neutral'}`} style={{ fontSize: 10 }}>
                {roleLabels[p.role] || p.role}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
