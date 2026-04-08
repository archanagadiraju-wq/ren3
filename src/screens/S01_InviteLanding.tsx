import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';

export default function S01_InviteLanding() {
  const { setCurrentScreen } = useApp();
  const [loading, setLoading] = useState(false);
  const [demoState, setDemoState] = useState<'normal' | 'expired' | 'used'>('normal');

  const handleSignIn = () => {
    if (demoState !== 'normal') return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setCurrentScreen('sso');
    }, 800);
  };

  const errorMessages: Record<string, string> = {
    expired: 'This invite link has expired. Please ask your administrator to send a new invite.',
    used: 'This invite link has already been used. Please sign in to your existing account.',
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-base)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    }}>
      <div style={{ width: '100%', maxWidth: 480 }}>
        {/* Card */}
        <div className="card" style={{ padding: 40 }}>
          {/* Logo */}
          <div style={{
            fontSize: 24,
            fontWeight: 600,
            color: 'var(--teal)',
            marginBottom: 24,
            letterSpacing: '-0.02em',
          }}>
            ReN3
          </div>

          <hr className="divider" style={{ margin: '0 0 24px' }} />

          {/* Heading */}
          <h1 style={{ fontSize: 22, fontWeight: 500, color: 'var(--teal)', marginBottom: 8 }}>
            You've been invited to ReN3
          </h1>

          {/* Inviter */}
          <p style={{ fontSize: 14, color: 'var(--neutral-400)', marginBottom: 16 }}>
            Alex Chen has invited you to <strong style={{ color: 'var(--neutral-600)' }}>Product Team</strong>
          </p>

          {/* Role badge */}
          <div style={{ marginBottom: 12 }}>
            <span className="badge badge-teal">Workspace User</span>
          </div>

          {/* Expiry */}
          <p style={{ fontSize: 12, color: 'var(--neutral-400)', marginBottom: 32 }}>
            Invite expires in <strong>47 hours</strong>
          </p>

          {/* CTA */}
          <button
            className={`btn btn-primary btn-full ${demoState !== 'normal' ? '' : ''}`}
            onClick={handleSignIn}
            disabled={loading || demoState !== 'normal'}
            style={{ marginBottom: demoState !== 'normal' ? 0 : 0 }}
          >
            {loading ? (
              <>
                <span className="loading-spinner" />
                Redirecting…
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="1" y="1" width="6.5" height="6.5" fill="#F25022"/>
                  <rect x="8.5" y="1" width="6.5" height="6.5" fill="#7FBA00"/>
                  <rect x="1" y="8.5" width="6.5" height="6.5" fill="#00A4EF"/>
                  <rect x="8.5" y="8.5" width="6.5" height="6.5" fill="#FFB900"/>
                </svg>
                Sign in with Contoso account
              </>
            )}
          </button>

          {/* Error state */}
          {demoState !== 'normal' && (
            <div style={{
              marginTop: 12,
              padding: 12,
              background: 'var(--amber-bg)',
              borderRadius: 'var(--radius-card)',
              fontSize: 13,
              color: 'var(--amber-text)',
              display: 'flex',
              gap: 8,
              alignItems: 'flex-start',
            }}>
              <span>⚠</span>
              <span>{errorMessages[demoState]}</span>
            </div>
          )}
        </div>

        {/* Demo toggles */}
        <div style={{
          marginTop: 16,
          textAlign: 'center',
          display: 'flex',
          gap: 16,
          justifyContent: 'center',
        }}>
          <button
            onClick={() => setDemoState(demoState === 'expired' ? 'normal' : 'expired')}
            style={{
              fontSize: 12,
              color: demoState === 'expired' ? 'var(--teal)' : 'var(--neutral-400)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            {demoState === 'expired' ? 'Reset to normal' : 'Show expired invite error'}
          </button>
          <button
            onClick={() => setDemoState(demoState === 'used' ? 'normal' : 'used')}
            style={{
              fontSize: 12,
              color: demoState === 'used' ? 'var(--teal)' : 'var(--neutral-400)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              textDecoration: 'underline',
            }}
          >
            {demoState === 'used' ? 'Reset to normal' : 'Show used invite error'}
          </button>
        </div>
      </div>
    </div>
  );
}
