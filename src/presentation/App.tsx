import { useEffect, useState } from 'react';
import type { DashboardSnapshot, LabStatus } from '@core';
import { ApiError, authService, createLabControlService, httpLabRepository, type AuthUser } from '@core';
import { Dashboard } from './components/Dashboard';
import { Header } from './components/Header';
import { HistoryPanel } from './components/HistoryPanel';
import { LabsPanel } from './components/LabsPanel';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { UsersPanel } from './components/UsersPanel';
import { BlocksPanel } from './components/BlocksPanel';
import type { Page } from './types';
import './styles.css';

const labControlService = createLabControlService(httpLabRepository);
function errorMessage(error: unknown) { return error instanceof ApiError ? error.message : 'Não foi possível se comunicar com o servidor. Tente novamente.'; }
function labErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Não foi possível se comunicar com o servidor. Tente novamente.';
  if (error.code === 'LAB_SUBNET_ALREADY_EXISTS') return 'Esta sub-rede já está sendo utilizada por outro laboratório.';
  if (error.code === 'LAB_SUBNET_OVERLAP' || error.code === 'LAB_SUBNET_OVERLAPS') return 'Esta sub-rede se sobrepõe à sub-rede de outro laboratório.';
  if (error.code === 'BLOCK_NOT_FOUND') return 'O bloco selecionado não existe mais. Escolha outro bloco.';
  return error.message;
}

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
  async function createLab(params: { name: string; blockId: string; subnet: string; status: LabStatus }) {
    try { const result = await labControlService.createLab(params); if (result.snapshot) setSnapshot(result.snapshot); return result.error; }
    catch (error) { return labErrorMessage(error); }
  }
  async function logout() { await authService.logout(); setUser(null); }

  if (restoringSession) return <main className="content">Carregando...</main>;
  if (!user) return <LoginScreen onLogin={setUser} />;
  if (loadError && !snapshot) return <main className="content"><p className="formError" role="alert">{loadError}</p></main>;
  if (!snapshot) return <main className="content">Carregando...</main>;
  return <div className="appShell"><Sidebar page={page} onPageChange={setPage} onLogout={logout} canManageUsers={user.role === 'ADMIN'} canManageBlocks={user.role === 'ADMIN'} /><main className="content">
    <Header onLogout={logout} userName={user.name ?? user.username} />
    {loadError ? <p className="formError" role="alert">{loadError}</p> : null}
    {page === 'dashboard' ? <Dashboard metrics={snapshot.metrics} labs={snapshot.labs} /> : null}
    {page === 'labs' ? <LabsPanel labs={snapshot.labs} toggleLab={toggleLab} createLab={createLab} canReconcileFirewall={user.role === 'ADMIN' || user.role === 'PROFESSOR'} /> : null}
    {page === 'history' ? <HistoryPanel history={snapshot.history} /> : null}
    {page === 'users' ? <UsersPanel currentUser={user} /> : null}
    {page === 'blocks' ? <BlocksPanel /> : null}
  </main></div>;
}
