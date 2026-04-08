import React from 'react';
import { PersonaSwitcher } from '../contexts/AppContext';

interface AppHeaderProps {
  title?: string;
}

export default function AppHeader({ title }: AppHeaderProps) {
  return (
    <div style={{
      height: 52,
      borderBottom: 'var(--border-card)',
      background: 'var(--bg-surface)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      flexShrink: 0,
    }}>
      <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)' }}>
        {title || ''}
      </div>
      <PersonaSwitcher />
    </div>
  );
}
