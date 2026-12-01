import { Building2, Clock, LayoutDashboard, LogOut, Server, Shield, UsersRound } from 'lucide-react';
import { Logo } from './Logo';
import type { Page } from '../types';

interface SidebarProps { page: Page; onPageChange: (page: Page) => void; onLogout: () => void; canManageUsers: boolean; canManageBlocks: boolean; }

export function Sidebar({ page, onPageChange, onLogout, canManageUsers, canManageBlocks }: SidebarProps) {
  return (
    <aside className="sidebar">
      <Logo compact inverted />
      <div className="sideStatus"><Shield size={18} /><div><strong>Firewall ativo</strong><span>SSH conectado</span></div></div>
      <nav>
        <button className={page === 'dashboard' ? 'active' : ''} onClick={() => onPageChange('dashboard')}><LayoutDashboard size={18} /> Dashboard</button>
        <button className={page === 'labs' ? 'active' : ''} onClick={() => onPageChange('labs')}><Server size={18} /> Laboratórios</button>
        {canManageUsers ? <button className={page === 'users' ? 'active' : ''} onClick={() => onPageChange('users')}><UsersRound size={18} /> Usuários</button> : null}
        {canManageBlocks ? <button className={page === 'blocks' ? 'active' : ''} onClick={() => onPageChange('blocks')}><Building2 size={18} /> Blocos</button> : null}
        {canManageUsers ? <button className={page === 'assignments' ? 'active' : ''} onClick={() => onPageChange('assignments')}><UsersRound size={18} /> Professores por Laboratório</button> : null}
        <button className={page === 'history' ? 'active' : ''} onClick={() => onPageChange('history')}><Clock size={18} /> Histórico</button>
      </nav>
      <button className="logout" onClick={onLogout}><LogOut size={18} /> Sair</button>
    </aside>
  );
}
