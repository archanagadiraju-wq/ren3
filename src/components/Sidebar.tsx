import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import type { Screen } from '../contexts/AppContext';

interface SidebarProps {
  activeScreen: Screen;
  onNavigate: (screen: Screen) => void;
  role: string;
}

function IconDashboard() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect x="2" y="2" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="11" y="2" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="2" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="11" y="11" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
    </svg>
  );
}

function IconWorkspaces() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M3 5a2 2 0 012-2h10a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V5z" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M7 9h6M7 12h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

function IconAutomations() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <circle cx="5" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5"/>
      <circle cx="15" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.5"/>
      <circle cx="15" cy="15" r="2.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M7.5 10h4M12.5 5.8l-3 3M12.5 14.2l-3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

function IconLibrary() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <rect x="2" y="3" width="4" height="14" rx="1" stroke="currentColor" strokeWidth="1.5"/>
      <rect x="8" y="3" width="4" height="14" rx="1" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M14 3l3.5 13.5M14 3l-1 .3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

function IconAdmin() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M10 2l1.5 4h4l-3 2.5 1 4.5L10 10.5 6.5 13l1-4.5L4.5 6h4L10 2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
    </svg>
  );
}

export default function Sidebar({ activeScreen, onNavigate, role }: SidebarProps) {
  const [expanded, setExpanded] = useState(true);
  const { currentPersona } = useApp();

  const navItems = [
    { id: 'dashboard' as Screen, label: 'Dashboard', icon: <IconDashboard /> },
    { id: 'workspace' as Screen, label: 'Workspaces', icon: <IconWorkspaces /> },
    { id: 'library' as Screen, label: 'Library', icon: <IconLibrary /> },
    { id: 'monitor' as Screen, label: 'Automations', icon: <IconAutomations /> },
    ...(role === 'TENANT_ADMIN' ? [{ id: 'admin' as Screen, label: 'Admin', icon: <IconAdmin /> }] : []),
  ];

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
    <div className={`sidebar ${expanded ? 'expanded' : ''}`} style={{ minHeight: '100vh' }}>
      {/* Logo and toggle */}
      <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: expanded ? 'space-between' : 'center', marginBottom: 8 }}>
        {expanded && <div className="sidebar-logo">Re<span>N3</span></div>}
        <button
          onClick={() => setExpanded(!expanded)}
          style={{
            width: 28,
            height: 28,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'var(--border-card)',
            borderRadius: 6,
            background: 'transparent',
            cursor: 'pointer',
            color: 'var(--neutral-400)',
            fontSize: 12,
            flexShrink: 0,
          }}
          title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {expanded ? '◀' : '▶'}
        </button>
      </div>

      {/* Nav items */}
      <nav className="sidebar-nav">
        {navItems.map(item => (
          <button
            key={item.id}
            className={`nav-item ${activeScreen === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
            title={!expanded ? item.label : undefined}
            style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
          >
            <span className="nav-icon">{item.icon}</span>
            {expanded && <span>{item.label}</span>}
          </button>
        ))}
      </nav>

      {/* User at bottom */}
      <div style={{
        marginTop: 'auto',
        paddingTop: 16,
        borderTop: 'var(--border-card)',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: expanded ? 8 : 0,
        justifyContent: expanded ? 'flex-start' : 'center',
        flexDirection: 'column',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', justifyContent: expanded ? 'flex-start' : 'center' }}>
          <div className="avatar avatar-sm">{currentPersona.initials}</div>
          {expanded && (
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--neutral-900)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentPersona.name}
              </div>
              <span className={`badge ${roleColors[currentPersona.role] || 'badge-neutral'}`} style={{ fontSize: 10 }}>
                {roleLabels[currentPersona.role] || currentPersona.role}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
