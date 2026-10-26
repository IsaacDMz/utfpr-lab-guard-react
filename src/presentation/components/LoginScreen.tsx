import { FormEvent, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { ApiError, authService, type AuthUser } from '@core';
import { Logo } from './Logo';

interface LoginScreenProps { onLogin: (user: AuthUser) => void; }
type Mode = 'login' | 'register';
function authErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.code === 'ACCOUNT_INACTIVE') return 'Sua conta foi criada e ainda aguarda ativação por um responsável.';
    if (error.code === 'AUTH_INVALID_CREDENTIALS') return 'Usuário ou senha inválidos.';
    return error.message;
  }
  return 'Não foi possível se comunicar com o servidor. Tente novamente.';
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [submitting, setSubmitting] = useState(false);
  function changeMode(nextMode: Mode) { setMode(nextMode); setError(''); setNotice(''); setEmail(''); setPassword(''); }
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setNotice(''); setSubmitting(true);
    try {
      if (mode === 'register') { await authService.register({ username, email, password }); setNotice('Conta criada com sucesso. Aguarde a aprovação de um responsável antes de entrar.'); setMode('login'); setEmail(''); setPassword(''); }
      else onLogin(await authService.login({ email, password }));
    } catch (requestError) { setError(authErrorMessage(requestError)); }
    finally { setSubmitting(false); }
  }
  return <main className="loginPage"><section className="hero"><div className="heroPattern" /><div className="heroContent">
    <Logo /><div className="badge"><span /> Firewall on-line · IPTables</div><h1>Controle de Acesso<br />aos Laboratórios.</h1>
    <p>Gerencie o acesso à Internet dos laboratórios de informática da UTFPR com bloqueios e liberações em tempo real através do firewall Linux.</p>
    <div className="stats"><div><b>08</b><span>Laboratórios</span></div><div><b>04</b><span>Blocos</span></div><div><b>08</b><span>Subredes</span></div></div>
  </div></section><section className="loginSide"><div className="loginCard"><Logo /><div className="restricted"><ShieldCheck size={16} /><span>Acesso restrito</span></div>
    <h2>{mode === 'login' ? 'Entrar no sistema' : 'Criar conta'}</h2><p>{mode === 'login' ? 'Use suas credenciais institucionais para acessar o painel.' : 'Sua conta será liberada após aprovação de um responsável.'}</p>
    <form onSubmit={handleSubmit}>{mode === 'register' ? <label>Nome<input value={username} onChange={(event) => setUsername(event.target.value)} aria-label="Nome" autoComplete="username" placeholder="Ex.: Isaac Teste" required /></label> : null}
      <label>E-mail<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} aria-label="E-mail" autoComplete="email" placeholder="nome@utfpr.edu.br" maxLength={255} required /></label>
      <label>Senha<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} aria-label="Senha" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /></label>
      {error ? <p className="formError" role="alert">{error}</p> : null}{notice ? <p className="formNotice" role="status">{notice}</p> : null}
      <button className="primary" type="submit" disabled={submitting}>{submitting ? 'Aguarde...' : mode === 'login' ? <>Entrar <ArrowRight size={18} /></> : 'Criar conta'}</button>
    </form><button className="authLink" type="button" onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Ainda não possui conta? Cadastre-se' : 'Já possui conta? Entrar'}</button><small>Sistema TCC · UTFPR · Acesso via SSH ao firewall</small>
  </div></section></main>;
}
