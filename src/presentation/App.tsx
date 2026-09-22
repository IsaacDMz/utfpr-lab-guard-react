import { useEffect, useState } from 'react';
import type { DashboardSnapshot, LabStatus } from '@core';
import { ApiError, authService, createLabControlService, httpLabRepository, type AuthUser } from '@core';
import { Dashboard } from './components/Dashboard';
import { Header } from './components/Header';
import { HistoryPanel } from './components/HistoryPanel';
import { LabsPanel } from './components/LabsPanel';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import type { Page } from './types';
import './styles.css';

const labControlService = createLabControlService(httpLabRepository);
function errorMessage(error: unknown) { return error instanceof ApiError ? error.message : 'Não foi possível se comunicar com o servidor. Tente novamente.'; }

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [restoringSession, setRestoringSession] = useState(true);
  const [page, setPage] = useState<Page>('dashboard');
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    authService.restoreSession().then((restoredUser) => { if (active) { setUser(restoredUser); setRestoringSession(false); } });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) { setSnapshot(null); return; }
    let active = true;
    setLoadError('');
    labControlService.bootstrap().then((data) => { if (active) setSnapshot(data); }).catch((error: unknown) => { if (active) setLoadError(errorMessage(error)); });
    return () => { active = false; };
  }, [user]);

  async function toggleLab(id: number, nextStatus: LabStatus) {
    try { const result = await labControlService.toggleLab({ id, nextStatus }); if (result) setSnapshot(result); }
    catch (error) { setLoadError(errorMessage(error)); }
  }
  async function createLab(params: { name: string; block: string; subnet: string; status: LabStatus }) {
    try { const result = await labControlService.createLab(params); if (result.snapshot) setSnapshot(result.snapshot); return result.error; }
    catch (error) { return errorMessage(error); }
  }
  async function logout() { await authService.logout(); setUser(null); }

  if (restoringSession) return <main className="content">Carregando...</main>;
  if (!user) return <LoginScreen onLogin={setUser} />;
  if (loadError && !snapshot) return <main className="content"><p className="formError" role="alert">{loadError}</p></main>;
  if (!snapshot) return <main className="content">Carregando...</main>;
  return <div className="appShell"><Sidebar page={page} onPageChange={setPage} onLogout={logout} /><main className="content">
    <Header onLogout={logout} userName={user.name ?? user.username} />
    {loadError ? <p className="formError" role="alert">{loadError}</p> : null}
    {page === 'dashboard' ? <Dashboard metrics={snapshot.metrics} labs={snapshot.labs} /> : null}
    {page === 'labs' ? <LabsPanel labs={snapshot.labs} toggleLab={toggleLab} createLab={createLab} /> : null}
    {page === 'history' ? <HistoryPanel history={snapshot.history} /> : null}
  </main></div>;
}
