import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';

export default function S02_SSOLogin() {
  const { setCurrentScreen } = useApp();
  const [loading, setLoading] = useState(false);

  const handleSignIn = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setCurrentScreen('dashboard');
    }, 1000);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#F3F2F1',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    }}>
      <div style={{
        width: '100%',
        maxWidth: 440,
        background: '#FFFFFF',
        borderRadius: 4,
        padding: 44,
      }}>
        {/* Microsoft logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
          <svg width="21" height="21" viewBox="0 0 21 21" fill="none">
            <rect x="0" y="0" width="10" height="10" fill="#F25022"/>
            <rect x="11" y="0" width="10" height="10" fill="#7FBA00"/>
            <rect x="0" y="11" width="10" height="10" fill="#00A4EF"/>
            <rect x="11" y="11" width="10" height="10" fill="#FFB900"/>
          </svg>
          <span style={{ fontSize: 18, fontWeight: 600, color: '#1A1A1A', letterSpacing: '-0.01em' }}>Microsoft</span>
        </div>

        {/* Header */}
        <h2 style={{ fontSize: 24, fontWeight: 600, color: '#1A1A1A', marginBottom: 4, lineHeight: 1.2 }}>
          Sign in
        </h2>
        <p style={{ fontSize: 15, color: '#444', marginBottom: 24 }}>
          Contoso Ltd
        </p>

        {/* Email field */}
        <div style={{ marginBottom: 20 }}>
          <input
            type="email"
            readOnly
            value="jordan@contoso.com"
            className="form-input w-full"
            style={{
              background: '#FAFAFA',
              color: '#1A1A1A',
              fontSize: 15,
              borderColor: '#8A8886',
              cursor: 'default',
            }}
          />
        </div>

        {/* Sign in button */}
        <button
          onClick={handleSignIn}
          disabled={loading}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            width: '100%',
            height: 40,
            background: loading ? '#106EBE' : '#0078D4',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: 2,
            fontSize: 15,
            fontFamily: 'var(--font-sans)',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'background 150ms ease',
          }}
        >
          {loading ? (
            <>
              <div style={{
                width: 16,
                height: 16,
                border: '2px solid rgba(255,255,255,0.3)',
                borderTopColor: '#FFFFFF',
                borderRadius: '50%',
                animation: 'spin 0.7s linear infinite',
              }} />
              Signing in…
            </>
          ) : 'Sign in'}
        </button>

        {/* Disclaimer */}
        <p style={{ fontSize: 12, color: '#888780', marginTop: 24, lineHeight: 1.5 }}>
          This is a simulated Entra ID login for development purposes. No credentials are verified.
        </p>

        {/* Terms links (Microsoft-style) */}
        <div style={{ marginTop: 20, display: 'flex', gap: 16, fontSize: 12, color: '#0078D4' }}>
          <a href="#" onClick={e => e.preventDefault()}>Terms of use</a>
          <a href="#" onClick={e => e.preventDefault()}>Privacy & cookies</a>
        </div>
      </div>
    </div>
  );
}
