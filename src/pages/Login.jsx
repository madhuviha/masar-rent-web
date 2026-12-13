import { useEffect, useState } from 'react';
import { LogIn, Eye, EyeOff, ArrowLeft, Mail, KeyRound } from 'lucide-react';
import { api, useStore } from '../lib/store.jsx';
import { passwordProblems } from '../lib/password.js';
import s from './Login.module.css';

function Frame({ children }) {
  return (
    <div className={s.page}>
      <div className={s.box}>
        <div className={s.brand}><span className={s.logo}>M</span>MASAR <b>RENT</b></div>
        {children}
      </div>
    </div>
  );
}

export function PasswordInput({ value, onChange, label = 'Password', autoComplete = 'current-password', id }) {
  const [show, setShow] = useState(false);
  return (
    <label className={s.field} htmlFor={id}><span>{label}</span>
      <span className={s.pw}>
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </span>
    </label>
  );
}

export function PasswordRules({ password, email }) {
  const rules = passwordProblems(password, email);
  return (
    <ul className={s.rules}>
      {rules.map((r) => <li key={r.text} className={r.ok ? s.ok : ''}>{r.ok ? '✓' : '•'} {r.text}</li>)}
    </ul>
  );
}

export default function Login() {
  const { refresh } = useStore();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      if (mode === 'login') {
        await api('/auth/login', { method: 'POST', body: { email: email.trim(), password } });
        setPassword('');
        await refresh();
      } else {
        const r = await api('/auth/forgot', { method: 'POST', body: { email: email.trim() } });
        setMsg({ tone: 'ok', text: r.message });
      }
    } catch (err) {
      setMsg({ tone: 'bad', text: err.message });
    } finally { setBusy(false); }
  };

  return (
    <Frame>
      <h1>{mode === 'login' ? 'Sign in' : 'Forgot password'}</h1>
      {mode === 'forgot' && <p className={s.lead}>Enter your email. We will send a link to set a new password.</p>}
      <form onSubmit={submit} className={s.form}>
        <label className={s.field}><span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />
        </label>
        {mode === 'login' && <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} />}
        {msg && <p className={msg.tone === 'ok' ? s.success : s.error} role="alert">{msg.text}</p>}
        <button type="submit" className={s.submit} disabled={busy}>
          {mode === 'login' ? <><LogIn size={18} />Sign in</> : <><Mail size={18} />Send reset link</>}
        </button>
      </form>
      <button type="button" className={s.link} onClick={() => { setMode(mode === 'login' ? 'forgot' : 'login'); setMsg(null); }}>
        {mode === 'login' ? 'Forgot password?' : <><ArrowLeft size={14} /> Back to sign in</>}
      </button>
    </Frame>
  );
}

// Opened from the invite or reset email: #/set-password?token=...
export function SetPassword() {
  const token = new URLSearchParams(window.location.hash.split('?')[1] || '').get('token');
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    api(`/auth/token?token=${encodeURIComponent(token || '')}`).then(setInfo).catch((e) => setError(e.message));
  }, [token]);

  const submit = async (e) => {
    e.preventDefault();
    if (pw !== pw2) { setError('The two passwords are not the same'); return; }
    try {
      await api('/auth/set-password', { method: 'POST', body: { token, password: pw } });
      setDone(true);
    } catch (err) { setError(err.message); }
  };

  const toLogin = () => { window.location.hash = '/'; };
  if (done) return <Frame><h1>Password saved</h1><p className={s.lead}>You can now sign in with your new password.</p><button type="button" className={s.submit} onClick={toLogin}><LogIn size={18} />Go to sign in</button></Frame>;
  if (!info) return <Frame><h1>Set password</h1>{error ? <><p className={s.error}>{error}</p><button type="button" className={s.link} onClick={toLogin}><ArrowLeft size={14} /> Back to sign in</button></> : <p className={s.lead}>Checking link…</p>}</Frame>;

  return (
    <Frame>
      <h1>{info.kind === 'invite' ? `Welcome, ${info.name}` : 'Set a new password'}</h1>
      <p className={s.lead}><KeyRound size={14} /> {info.email}</p>
      <form onSubmit={submit} className={s.form}>
        <input type="email" value={info.email} autoComplete="username" readOnly hidden />
        <PasswordInput id="pw1" label="New password" value={pw} onChange={(e) => { setPw(e.target.value); setError(''); }} autoComplete="new-password" />
        <PasswordRules password={pw} email={info.email} />
        <PasswordInput id="pw2" label="Type it again" value={pw2} onChange={(e) => { setPw2(e.target.value); setError(''); }} autoComplete="new-password" />
        {error && <p className={s.error} role="alert">{error}</p>}
        <button type="submit" className={s.submit} disabled={passwordProblems(pw, info.email).some((r) => !r.ok) || !pw2}>Save password</button>
      </form>
    </Frame>
  );
}
