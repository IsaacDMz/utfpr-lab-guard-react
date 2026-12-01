import { Bell, LogOut, UserRound } from 'lucide-react';

interface HeaderProps { onLogout: () => void; userName: string; role: 'ADMIN' | 'PROFESSOR'; }

export function Header({ onLogout, userName, role }: HeaderProps) {
  return (
    <header className="topbar">
      <div><p className="eyebrow">Painel administrativo</p><h1>Controle de Acesso UTFPR</h1></div>
      <div className="topActions">
        <button className="iconButton" type="button" title="Notificações"><Bell size={18} /></button>
        <button className="user" type="button" onClick={onLogout} title="Sair do sistema">
          <UserRound size={18} /><span>{userName}<small>{role === 'ADMIN' ? 'Administrador' : 'Professor'}</small></span><LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
