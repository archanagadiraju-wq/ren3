import React, { useState } from 'react';
import { USERS_LIST, MCP_SERVERS, WORKSPACES } from '../data/mock';
import AuditTable from '../components/AuditTable';
import { useApp } from '../contexts/AppContext';

type AdminTab = 'users' | 'workspaces' | 'mcp' | 'audit' | 'security';

function UserRoleBadge({ role }: { role: string }) {
  if (role === 'TENANT_ADMIN') return <span className="badge badge-teal">Tenant Admin</span>;
  if (role === 'WORKSPACE_ADMIN') return <span className="badge badge-purple">WS Admin</span>;
  return <span className="badge badge-neutral">WS User</span>;
}

function UserStatusBadge({ status }: { status: string }) {
  if (status === 'Active') return <span className="badge badge-success">Active</span>;
  if (status === 'Invited') return <span className="badge badge-amber">Invited</span>;
  return <span className="badge badge-neutral">{status}</span>;
}

function MCPStatusBadge({ status }: { status: string }) {
  if (status === 'connected') return <span className="badge badge-success"><span className="dot" style={{ width: 6, height: 6, background: '#10B981' }} />Connected</span>;
  return <span className="badge badge-error"><span className="dot dot-error" style={{ width: 6, height: 6 }} />Error</span>;
}

export default function S10_AdminConsole() {
  const { showToast } = useApp();
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('WORKSPACE_USER');
  const [inviteSent, setInviteSent] = useState(false);
  const [securityForm, setSecurityForm] = useState({
    sessionTimeout: '60',
    allowedDomains: 'contoso.com',
    piiPatterns: 'SSN, credit card, email',
    tenantId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  });

  const handleInvite = () => {
    setInviteSent(true);
    setTimeout(() => {
      setInviteModalOpen(false);
      setInviteSent(false);
      setInviteEmail('');
      showToast(`Invite sent to ${inviteEmail}`);
    }, 1200);
  };

  const TABS: { id: AdminTab; label: string }[] = [
    { id: 'users', label: 'Users' },
    { id: 'workspaces', label: 'Workspaces' },
    { id: 'mcp', label: 'MCP Servers' },
    { id: 'audit', label: 'Audit Log' },
    { id: 'security', label: 'Security' },
  ];

  return (
    <div style={{ flex: 1, overflowY: 'auto' }}>
      <div className="page-container">
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 22, fontWeight: 500, color: 'var(--teal)', marginBottom: 4 }}>Admin Console</h1>
          <p style={{ fontSize: 14, color: 'var(--neutral-400)' }}>Manage users, workspaces, integrations, and security settings</p>
        </div>

        {/* Tabs */}
        <div className="tab-bar" style={{ marginBottom: 24 }}>
          {TABS.map(tab => (
            <button
              key={tab.id}
              className={`tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              style={{ background: 'none', border: 'none', fontFamily: 'var(--font-sans)' }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Users tab */}
        {activeTab === 'users' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 500, color: 'var(--neutral-900)' }}>
                Users ({USERS_LIST.length})
              </div>
              <button className="btn btn-primary" onClick={() => setInviteModalOpen(true)}>
                + Invite user
              </button>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name / Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Last login</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {USERS_LIST.map(user => (
                      <tr key={user.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div className="avatar avatar-sm">{user.name.split(' ').map(n => n[0]).join('')}</div>
                            <div>
                              <div style={{ fontWeight: 500, color: 'var(--neutral-900)', fontSize: 14 }}>{user.name}</div>
                              <div className="text-muted">{user.email}</div>
                            </div>
                          </div>
                        </td>
                        <td><UserRoleBadge role={user.role} /></td>
                        <td><UserStatusBadge status={user.status} /></td>
                        <td><span className="text-muted">{user.lastLogin}</span></td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-ghost" style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                              onClick={() => showToast(`Editing ${user.name}`)}>Edit</button>
                            {user.status === 'Invited' ? (
                              <button className="btn btn-ghost" style={{ height: 28, padding: '0 10px', fontSize: 12, color: 'var(--teal)', borderColor: 'var(--teal)' }}
                                onClick={() => showToast(`Invite resent to ${user.email}`)}>Resend</button>
                            ) : (
                              <button className="btn btn-danger" style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                                onClick={() => showToast(`${user.name} suspended`)}>Suspend</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Workspaces tab */}
        {activeTab === 'workspaces' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 500, color: 'var(--neutral-900)' }}>
                Workspaces ({WORKSPACES.length})
              </div>
              <button className="btn btn-primary" onClick={() => showToast('Create workspace — coming soon')}>
                + Create workspace
              </button>
            </div>

            <div className="grid-2">
              {WORKSPACES.map(ws => (
                <div key={ws.id} className="card" style={{ paddingLeft: 23, position: 'relative', overflow: 'hidden' }}>
                  <div style={{
                    position: 'absolute', left: 0, top: 0, bottom: 0, width: 3,
                    borderRadius: '8px 0 0 8px',
                    background: ws.owned ? 'var(--teal)' : ws.aiActive ? 'var(--purple)' : 'var(--neutral-200)',
                  }} />
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--neutral-900)' }}>{ws.name}</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {ws.owned && <span className="badge badge-teal">Owner</span>}
                      {ws.aiActive && <span className="badge badge-purple">AI Active</span>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 20, marginBottom: 12 }}>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--neutral-900)' }}>{ws.memberCount}</div>
                      <div className="text-muted">members</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--neutral-900)' }}>{ws.dataSources}</div>
                      <div className="text-muted">sources</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-ghost" style={{ fontSize: 12, height: 28 }}
                      onClick={() => showToast(`Managing ${ws.name}`)}>Manage</button>
                    <button className="btn btn-danger" style={{ fontSize: 12, height: 28 }}
                      onClick={() => showToast(`Archive ${ws.name}?`)}>Archive</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MCP Servers tab */}
        {activeTab === 'mcp' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 500, color: 'var(--neutral-900)' }}>
                MCP Servers ({MCP_SERVERS.length})
              </div>
              <button className="btn btn-primary" onClick={() => showToast('Register new MCP server')}>
                + Register new
              </button>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Auth</th>
                      <th>Tools</th>
                      <th>Last used</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MCP_SERVERS.map(srv => (
                      <tr key={srv.id}>
                        <td>
                          <div style={{ fontWeight: 500, color: 'var(--neutral-900)', fontSize: 14 }}>{srv.name}</div>
                        </td>
                        <td>
                          <span className={`badge ${srv.type === 'Read' ? 'badge-teal' : srv.type === 'Write' ? 'badge-purple' : 'badge-neutral'}`} style={{ fontSize: 11 }}>
                            {srv.type}
                          </span>
                        </td>
                        <td>
                          <span className="tool-pill" style={{ fontSize: 11 }}>{srv.auth}</span>
                        </td>
                        <td>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, color: 'var(--neutral-900)' }}>
                            {srv.tools}
                          </span>
                        </td>
                        <td><span className="text-muted">{srv.lastUsed}</span></td>
                        <td><MCPStatusBadge status={srv.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Audit log tab */}
        {activeTab === 'audit' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div style={{ fontSize: 16, fontWeight: 500, color: 'var(--neutral-900)' }}>Audit Log</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="date"
                  className="form-input"
                  defaultValue="2026-04-01"
                  style={{ width: 140, height: 36 }}
                />
                <input
                  type="date"
                  className="form-input"
                  defaultValue="2026-04-05"
                  style={{ width: 140, height: 36 }}
                />
                <button className="btn btn-secondary" onClick={() => showToast('Audit log exported as CSV')}>
                  Export CSV
                </button>
              </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <AuditTable />
            </div>
          </div>
        )}

        {/* Security tab */}
        {activeTab === 'security' && (
          <div>
            <div style={{ fontSize: 16, fontWeight: 500, color: 'var(--neutral-900)', marginBottom: 20 }}>
              Security settings
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              {/* Identity */}
              <div className="card">
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--neutral-900)', marginBottom: 16 }}>
                  Identity provider
                </div>
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <label className="form-label">Entra ID Tenant</label>
                  <input
                    className="form-input"
                    value={securityForm.tenantId}
                    onChange={e => setSecurityForm(p => ({ ...p, tenantId: e.target.value }))}
                    style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Allowed domains</label>
                  <input
                    className="form-input"
                    value={securityForm.allowedDomains}
                    onChange={e => setSecurityForm(p => ({ ...p, allowedDomains: e.target.value }))}
                    placeholder="e.g. contoso.com, fabrikam.com"
                  />
                </div>
                <div style={{ marginTop: 12, padding: 10, background: 'var(--teal-light)', borderRadius: 'var(--radius-card)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="dot dot-teal" />
                    <span style={{ fontSize: 13, color: 'var(--teal)', fontWeight: 500 }}>Entra ID connected</span>
                  </div>
                  <div className="text-muted" style={{ marginTop: 4 }}>MFA enforcement delegated to conditional access policies</div>
                </div>
              </div>

              {/* Session */}
              <div className="card">
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--neutral-900)', marginBottom: 16 }}>
                  Session settings
                </div>
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <label className="form-label">Session timeout (minutes)</label>
                  <input
                    className="form-input"
                    type="number"
                    value={securityForm.sessionTimeout}
                    onChange={e => setSecurityForm(p => ({ ...p, sessionTimeout: e.target.value }))}
                    min={5}
                    max={480}
                  />
                </div>
                <div style={{ padding: 10, background: 'var(--neutral-50)', borderRadius: 'var(--radius-card)' }}>
                  <div style={{ fontSize: 12, color: 'var(--neutral-600)' }}>
                    Tokens at rest: <strong>AES-256 encrypted</strong>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--neutral-600)', marginTop: 4 }}>
                    Cookies: <strong>HttpOnly, Secure, SameSite=Strict</strong>
                  </div>
                </div>
              </div>

              {/* PII */}
              <div className="card">
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--neutral-900)', marginBottom: 16 }}>
                  PII detection patterns
                </div>
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <label className="form-label">Detected patterns</label>
                  <textarea
                    className="form-input form-textarea"
                    value={securityForm.piiPatterns}
                    onChange={e => setSecurityForm(p => ({ ...p, piiPatterns: e.target.value }))}
                    style={{ minHeight: 80 }}
                  />
                  <div className="text-muted" style={{ marginTop: 4 }}>
                    Comma-separated. Matched content will be redacted from AI responses.
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {['SSN', 'Credit card', 'Email', 'Phone', 'Passport'].map(tag => (
                    <span key={tag} className="badge badge-amber" style={{ fontSize: 11 }}>{tag}</span>
                  ))}
                </div>
              </div>

              {/* Compliance */}
              <div className="card">
                <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--neutral-900)', marginBottom: 16 }}>
                  Compliance
                </div>
                {[
                  { label: 'Audit logging', enabled: true },
                  { label: 'Data residency: EU', enabled: true },
                  { label: 'GDPR mode', enabled: true },
                  { label: 'SOC 2 controls', enabled: true },
                  { label: 'Federated search only', enabled: false },
                ].map(item => (
                  <div key={item.label} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '8px 0', borderBottom: 'var(--border-card)',
                  }}>
                    <span style={{ fontSize: 13, color: 'var(--neutral-600)' }}>{item.label}</span>
                    <div style={{
                      width: 36, height: 20, borderRadius: 10,
                      background: item.enabled ? 'var(--teal)' : 'var(--neutral-200)',
                      position: 'relative', cursor: 'pointer',
                      transition: 'background var(--transition)',
                    }}>
                      <div style={{
                        width: 16, height: 16, borderRadius: '50%', background: 'var(--white)',
                        position: 'absolute', top: 2, left: item.enabled ? 18 : 2,
                        transition: 'left var(--transition)',
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 24, display: 'flex', gap: 12 }}>
              <button
                className="btn btn-primary"
                onClick={() => showToast('Security settings saved')}
              >
                Save settings
              </button>
              <button className="btn btn-ghost" onClick={() => showToast('Settings reset to defaults')}>
                Reset to defaults
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Invite user modal */}
      {inviteModalOpen && (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setInviteModalOpen(false); }}>
          <div className="modal" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <div className="modal-title">Invite user</div>
              <button onClick={() => setInviteModalOpen(false)} style={{
                width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: 'var(--border-card)', borderRadius: 6, background: 'transparent',
                cursor: 'pointer', color: 'var(--neutral-400)', fontSize: 16,
              }}>×</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Email address</label>
                <input
                  className="form-input"
                  type="email"
                  placeholder="user@contoso.com"
                  value={inviteEmail}
                  onChange={e => setInviteEmail(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label className="form-label">Role</label>
                <select
                  className="form-input form-select"
                  value={inviteRole}
                  onChange={e => setInviteRole(e.target.value)}
                >
                  <option value="WORKSPACE_USER">Workspace User</option>
                  <option value="WORKSPACE_ADMIN">Workspace Admin</option>
                  <option value="TENANT_ADMIN">Tenant Admin</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Workspace (optional)</label>
                <select className="form-input form-select">
                  <option value="">— none —</option>
                  {WORKSPACES.map(ws => (
                    <option key={ws.id} value={ws.id}>{ws.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Personal message (optional)</label>
                <textarea
                  className="form-input form-textarea"
                  placeholder="Add a note to the invite email…"
                  style={{ minHeight: 60 }}
                />
              </div>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button className="btn btn-ghost" onClick={() => setInviteModalOpen(false)}>Cancel</button>
                <button
                  className="btn btn-primary"
                  onClick={handleInvite}
                  disabled={!inviteEmail || inviteSent}
                >
                  {inviteSent ? (
                    <>
                      <span className="loading-spinner" />
                      Sending…
                    </>
                  ) : 'Send invite'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
