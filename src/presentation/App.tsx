import { useEffect, useState } from 'react';
import type { DashboardSnapshot, LabStatus } from '@core';
import { apiErrorMessage, authService, createLabControlService, httpLabRepository, calculateMetrics, type LabMutationResult, type AuthUser } from '@core';
import { Dashboard } from './components/Dashboard';
import { Header } from './components/Header';
import { HistoryPanel } from './components/HistoryPanel';
import { LabsPanel } from './components/LabsPanel';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { UsersPanel } from './components/UsersPanel';
import { AssignmentsPanel } from './components/AssignmentsPanel';
import { BlocksPanel } from './components/BlocksPanel';
import type { Page } from './types';
import './styles.css';

const labControlService = createLabControlService(httpLabRepository);

export function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [restoringSession, setRestoringSession] = useState(true);
  const [page, setPage] = useState<Page>('dashboard');
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [loadError, setLoadError] = useState('');
  const [sessionNotice, setSessionNotice] = useState('');
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    function endSession(event: Event) {
      setUser(null); setSnapshot(null); setPage('dashboard'); setLoadError('');
      setSessionNotice((event as CustomEvent).detail === 'ACCOUNT_INACTIVE' ? 'Sua conta está desativada. Procure um administrador.' : 'Sua sessão expirou. Entre novamente.');
    }
    window.addEventListener('labguard:session-ended', endSession);
    return () => window.removeEventListener('labguard:session-ended', endSession);
  }, []);

  function navigate(nextPage: Page) {
    if (['users', 'blocks', 'assignments'].includes(nextPage) && !isAdmin) return;
    setPage(nextPage);
  }

  async function refreshSnapshot() { setSnapshot(await labControlService.bootstrap()); }


  useEffect(() => {
    let active = true;
    authService.restoreSession().then((restoredUser) => { if (active) { setUser(restoredUser); setRestoringSession(false); } });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) { setSnapshot(null); return; }
    let active = true;
    setLoadError('');
    labControlService.bootstrap().then((data) => { if (active) setSnapshot(data); }).catch((error: unknown) => { if (active) setLoadError(apiErrorMessage(error)); });
    return () => { active = false; };
  }, [user]);

  function applyMutation(result: LabMutationResult) {
    setSnapshot((current) => {
      if (result.snapshot) return result.snapshot;
      if (!current) return current;
      const labs = [...current.labs.filter((lab) => lab.id !== result.lab.id), result.lab].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      return { ...current, labs, metrics: calculateMetrics(labs) };
    });
    setLoadError(result.refreshError ?? '');
  }

  async function toggleLab(id: number, nextStatus: LabStatus) {
    setLoadError('');
    try { const result = await labControlService.toggleLab({ id, nextStatus }); if (result) applyMutation(result); }
    catch (error) { setLoadError(apiErrorMessage(error)); throw error; }
  }
  async function createLab(params: { name: string; blockId: string; subnet: string; status: LabStatus }) {
    if (!isAdmin) return 'Apenas administradores podem cadastrar laboratórios.';
    try { const result = await labControlService.createLab(params); if (result.lab) applyMutation(result); return result.error; }
    catch (error) { return apiErrorMessage(error); }
  }
  async function logout() { try { await authService.logout(); } finally { setUser(null); setPage('dashboard'); setSnapshot(null); } }

  if (restoringSession) return <main className="content">Carregando...</main>;
  if (!user) return <>{sessionNotice ? <p className="formError" role="alert">{sessionNotice}</p> : null}<LoginScreen onLogin={(loggedIn) => { setSessionNotice(''); setLoadError(''); setPage('dashboard'); setUser(loggedIn); }} /></>;
  if (loadError && !snapshot) return <main className="content"><p className="formError" role="alert">{loadError}</p></main>;
  if (!snapshot) return <main className="content">Carregando...</main>;
  return <div className="appShell"><Sidebar page={page} onPageChange={navigate} onLogout={logout} canManageUsers={user.role === 'ADMIN'} canManageBlocks={user.role === 'ADMIN'} /><main className="content">
    <nav className="mobileNavigation" aria-label="Navegação do sistema"><label htmlFor="mobile-page">Página</label><select id="mobile-page" value={page} onChange={(event) => navigate(event.target.value as Page)}>
      <option value="dashboard">Dashboard</option><option value="labs">Laboratórios</option><option value="history">Histórico</option>
      {isAdmin ? <><option value="users">Usuários</option><option value="blocks">Blocos</option><option value="assignments">Professores por Laboratório</option></> : null}
    </select></nav>
    <Header onLogout={logout} userName={user.username} role={user.role} />
    {loadError ? <p className="formError" role="alert">{loadError}</p> : null}
    {page === 'dashboard' ? <Dashboard metrics={snapshot.metrics} labs={snapshot.labs} /> : null}
    {page === 'labs' ? <LabsPanel labs={snapshot.labs} toggleLab={toggleLab} createLab={createLab} canManageLabs={isAdmin} refreshSnapshot={refreshSnapshot} canReconcileFirewall={user.role === 'ADMIN' || user.role === 'PROFESSOR'} /> : null}
    {page === 'history' ? <HistoryPanel history={snapshot.history} /> : null}
    {page === 'assignments' && isAdmin ? <AssignmentsPanel /> : null}
    {page === 'users' && isAdmin ? <UsersPanel currentUser={user} /> : null}
    {page === 'blocks' && isAdmin ? <BlocksPanel /> : null}
  </main></div>;
}
