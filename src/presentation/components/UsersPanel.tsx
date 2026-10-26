import { useEffect, useState } from 'react';
import { ShieldCheck, UserRoundCheck, UsersRound } from 'lucide-react';
import { ApiError, type AuthUser, type SystemUser, userService } from '@core';

function errorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Não foi possível se comunicar com o servidor. Tente novamente.';
  if (error.code === 'AUTH_UNAUTHORIZED') return 'Sua sessão expirou. Entre novamente para continuar.';
  if (error.code === 'FORBIDDEN') return 'Apenas administradores podem gerenciar usuários.';
  if (error.code === 'USER_NOT_FOUND') return 'Usuário não encontrado.';
  return error.message;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value : date.toLocaleString('pt-BR');
}

interface UsersPanelProps { currentUser: AuthUser; }

export function UsersPanel({ currentUser }: UsersPanelProps) {
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [promotingId, setPromotingId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    userService.listUsers()
      .then((result) => { if (active) setUsers(result); })
      .catch((requestError: unknown) => { if (active) setError(errorMessage(requestError)); })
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
      setError(errorMessage(requestError));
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
      setError(errorMessage(requestError));
    } finally {
      setUpdatingStatusId(null);
    }
  }

  return <section className="panel">
    <div className="sectionTitle">
      <div><p className="eyebrow">Administração</p><h2>Usuários</h2><p>Gerencie os níveis de acesso ao sistema.</p></div>
      <div className="titleIcon"><UsersRound size={22} /></div>
    </div>
    {error ? <p className="formError" role="alert">{error}</p> : null}
    {loading ? <p className="emptyState">Carregando usuários...</p> : null}
    {!loading && !error ? <div className="usersList">
      {users.map((user) => {
        const isCurrentUser = user.id === currentUser.id || (!currentUser.id && user.username === currentUser.username);
        return <article className="userRow" key={user.id}>
        <div className="userIdentity"><div className="userAvatar"><UserRoundCheck size={19} /></div><div><strong>{user.username}</strong><span>{user.email}</span></div></div>
        <div><span className="columnLabel">Perfil</span><span className={user.role === 'ADMIN' ? 'role admin' : 'role'}>{user.role === 'ADMIN' ? <ShieldCheck size={15} /> : null}{user.role}</span></div>
        <div className="userState"><span className="columnLabel">Status</span><span className={user.isActive ? 'status open' : 'status blocked'}>{user.isActive ? 'Ativo' : 'Inativo'}</span></div>
        <div className="userDate"><span className="columnLabel">Cadastro</span>{formatDate(user.createdAt)}</div>
        <div className="userActions">{isCurrentUser ? <span className="currentUser">Sua conta</span> : <>
          {user.role === 'ADMIN' ? <span className="alreadyAdmin">Administrador</span> : <button type="button" className="promoteButton" onClick={() => promoteToAdmin(user)} disabled={promotingId === user.id || updatingStatusId === user.id}>{promotingId === user.id ? 'Promovendo...' : 'Tornar admin'}</button>}
          <button type="button" className={user.isActive ? 'deactivateButton' : 'activateButton'} onClick={() => updateActiveStatus(user)} disabled={updatingStatusId === user.id || promotingId === user.id}>{updatingStatusId === user.id ? 'Salvando...' : user.isActive ? 'Desativar' : 'Ativar'}</button>
        </>}</div>
      </article>;
      })}
      {!users.length ? <p className="emptyState">Nenhum usuário encontrado.</p> : null}
    </div> : null}
  </section>;
}
