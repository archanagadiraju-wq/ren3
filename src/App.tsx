import React from 'react';
import { AppProvider, useApp } from './contexts/AppContext';
import { PersonaSwitcher } from './contexts/AppContext';
import Sidebar from './components/Sidebar';
import Toast from './components/Toast';
import FlowRouter from './flows/FlowRouter';

import S01_InviteLanding from './screens/S01_InviteLanding';
import S02_SSOLogin from './screens/S02_SSOLogin';
import S03_Dashboard from './screens/S03_Dashboard';
import S04_WorkspaceView from './screens/S04_WorkspaceView';
import S07_ArtifactPreview from './screens/S07_ArtifactPreview';
import S08_WorkflowBuilder from './screens/S08_WorkflowBuilder';
import S09_WorkflowMonitor from './screens/S09_WorkflowMonitor';
import S10_AdminConsole from './screens/S10_AdminConsole';
import S11_Library from './screens/S11_Library';

function AppInner() {
  const { currentScreen, setCurrentScreen, currentPersona, toastMessage } = useApp();

  const showSidebar = !['invite', 'sso'].includes(currentScreen);
  const showHeader = !['invite', 'sso'].includes(currentScreen);

  const screenTitles: Record<string, string> = {
    dashboard: 'Dashboard',
    workspace: 'Workspace',
    library: 'Library',
    artifact: 'Artifact Preview',
    builder: 'Workflow Builder',
    monitor: 'Workflow Monitor',
    admin: 'Admin Console',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', paddingBottom: 48 }}>
      {/* Top bar */}
      {showHeader && (
        <div style={{
          height: 52,
          borderBottom: '1px solid var(--neutral-200)',
          background: 'var(--white)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          flexShrink: 0,
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--teal)', letterSpacing: '-0.02em' }}>
              ReN3
            </div>
            <span style={{ color: 'var(--neutral-200)' }}>|</span>
            <span style={{ fontSize: 14, color: 'var(--neutral-600)', fontWeight: 500 }}>
              {screenTitles[currentScreen] || ''}
            </span>
          </div>
          <PersonaSwitcher />
        </div>
      )}

      {/* Layout body */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', minHeight: 0, height: showHeader ? 'calc(100vh - 52px - 48px)' : 'calc(100vh - 48px)' }}>
        {/* Sidebar */}
        {showSidebar && (
          <Sidebar
            activeScreen={currentScreen}
            onNavigate={(screen) => setCurrentScreen(screen)}
            role={currentPersona.role}
          />
        )}

        {/* Main content */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
          {currentScreen === 'invite' && <S01_InviteLanding />}
          {currentScreen === 'sso' && <S02_SSOLogin />}
          {currentScreen === 'dashboard' && (
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <S03_Dashboard />
            </div>
          )}
          {currentScreen === 'workspace' && <S04_WorkspaceView />}
          {currentScreen === 'artifact' && <S07_ArtifactPreview />}
          {currentScreen === 'builder' && <S08_WorkflowBuilder />}
          {currentScreen === 'monitor' && <S09_WorkflowMonitor />}
          {currentScreen === 'admin' && <S10_AdminConsole />}
          {currentScreen === 'library' && <S11_Library />}
        </div>
      </div>

      {/* Toast */}
      {toastMessage && <Toast message={toastMessage} />}

      {/* Flow router bar */}
      <FlowRouter />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
