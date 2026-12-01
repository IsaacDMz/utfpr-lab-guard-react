import './AdminPanels.css';
import { IconActionButton } from './IconActionButton';
import { useEffect, useRef, useState } from 'react';
import { ShieldCheck, ShieldPlus, Power, Trash2, UserRoundCheck, UsersRound } from 'lucide-react';
import { apiErrorMessage, type AuthUser, type SystemUser, userService } from '@core';

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value : date.toLocaleString('pt-BR');
}

interface UsersPanelProps { currentUser: AuthUser; }

export function UsersPanel({ currentUser }: UsersPanelProps) {
  const [notice, setNotice] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const deleting = useRef(false);
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [promotingId, setPromotingId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    userService.listUsers()
      .then((result) => { if (active) setUsers(result); })
      .catch((requestError: unknown) => { if (active) setError(apiErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function promoteToAdmin(user: SystemUser) {
    setPromotingId(user.id);
    setError('');
    try {
      const promoted = await userService.promoteToAdmin(user.id);
      setUsers((current) => current.map((item) => item.id === promoted.id ? promoted : item));
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      setPromotingId(null);
    }
  }

  async function updateActiveStatus(user: SystemUser) {
    setUpdatingStatusId(user.id);
    setError('');
    try {
      const updated = await userService.updateActiveStatus(user.id, !user.isActive);
      setUsers((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      setUpdatingStatusId(null);
    }
  }

  async function deleteUser(user: SystemUser) {
    if (deleting.current || !window.confirm(`Excluir o usuário "${user.username}"? Ele deixará de aparecer na listagem e não poderá ser restaurado. Para permitir reativação, use Desativar.`)) return;
    deleting.current = true; setDeletingId(user.id); setError(''); setNotice('');
    try {
      await userService.deleteUser(user.id);
      setUsers((current) => current.filter((item) => item.id !== user.id));
      setNotice('Usuário excluído com sucesso.');
    } catch (requestError) { setError(apiErrorMessage(requestError)); }
    finally { deleting.current = false; setDeletingId(null); }
  }

  return <section className="panel adminPanel">
    <div className="sectionTitle">
      <div><p className="eyebrow">Administração</p><h2>Usuários</h2><p>Gerencie os níveis de acesso ao sistema.</p></div>
      <div className="titleIcon"><UsersRound size={22} /></div>
    </div>
    {notice ? <p className="formNotice" role="status">{notice}</p> : null}
    {error ? <p className="formError" role="alert">{error}</p> : null}
    {loading ? <p className="emptyState">Carregando usuários...</p> : null}
    {!loading ? <div className="usersList">
      {users.map((user) => {
        const isCurrentUser = user.id === currentUser.id || (!currentUser.id && user.username === currentUser.username);
        return <article className="userRow" key={user.id}>
        <div className="userIdentity"><div className="userAvatar"><UserRoundCheck size={19} aria-hidden="true" /></div><div className="userIdentityText"><strong>{user.username}</strong><span>{user.email}</span></div></div>
        <div className="userDetails">
        <div><span className="columnLabel">Perfil</span><span className={user.role === 'ADMIN' ? 'role admin' : 'role'}>{user.role === 'ADMIN' ? <ShieldCheck size={15} /> : null}{user.role === 'ADMIN' ? 'Administrador' : 'Professor'}</span></div>
        <div className="userState"><span className="columnLabel">Status</span><span className={user.isActive ? 'status open' : 'status blocked'}>{user.isActive ? 'Ativo' : 'Inativo'}</span></div>
        <div className="userDate"><span className="columnLabel">Cadastro</span>{formatDate(user.createdAt)}</div>
        </div>
        <div className="userActions" role="group" aria-label={`Ações de ${user.username}`}>{isCurrentUser ? <span className="currentUser">Sua conta</span> : <>
          <span className="userPromotionSlot">{user.role !== 'ADMIN' ? <IconActionButton icon={ShieldPlus} label={`Promover ${user.username} a administrador`} variant="warning" onClick={() => promoteToAdmin(user)} loading={promotingId === user.id} disabled={!!promotingId || !!updatingStatusId || !!deletingId} /> : null}</span>
          <IconActionButton icon={Power} label={`${user.isActive ? 'Desativar' : 'Ativar'} ${user.username}`} variant={user.isActive ? 'default' : 'warning'} onClick={() => updateActiveStatus(user)} loading={updatingStatusId === user.id} disabled={!!promotingId || !!updatingStatusId || !!deletingId} />
          <IconActionButton icon={Trash2} label={`Excluir ${user.username}`} variant="danger" onClick={() => deleteUser(user)} loading={deletingId === user.id} disabled={!!promotingId || !!updatingStatusId || !!deletingId} />
        </>}</div>
      </article>;
      })}
      {!users.length ? <p className="emptyState">Nenhum usuário encontrado.</p> : null}
    </div> : null}
  </section>;
}
