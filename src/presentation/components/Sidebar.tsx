import { Clock, LayoutDashboard, LogOut, Server, Shield } from 'lucide-react';
import { Logo } from './Logo';
import type { Page } from '../types';

interface SidebarProps { page: Page; onPageChange: (page: Page) => void; onLogout: () => void; }

export function Sidebar({ page, onPageChange, onLogout }: SidebarProps) {
  return (
    <aside className="sidebar">
      <Logo compact inverted />
      <div className="sideStatus"><Shield size={18} /><div><strong>Firewall ativo</strong><span>SSH conectado</span></div></div>
      <nav>
        <button className={page === 'dashboard' ? 'active' : ''} onClick={() => onPageChange('dashboard')}><LayoutDashboard size={18} /> Dashboard</button>
        <button className={page === 'labs' ? 'active' : ''} onClick={() => onPageChange('labs')}><Server size={18} /> Laboratórios</button>
        <button className={page === 'history' ? 'active' : ''} onClick={() => onPageChange('history')}><Clock size={18} /> Histórico</button>
      </nav>
      <button className="logout" onClick={onLogout}><LogOut size={18} /> Sair</button>
    </aside>
  );
}
