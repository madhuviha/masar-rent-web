import { useState } from 'react';
import { LogIn } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { ROLES } from '../lib/roles.js';
import s from './Login.module.css';

// Demo sign-in: pick an account. Real email + password sign-in comes with the backend.
export default function Login() {
  const { state, dispatch } = useStore();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const company = (id) => state.companies.find((c) => c.id === id);

  const signIn = (u) => {
    if (!u) { setError('No account with this email'); return; }
    if (!u.active) { setError('This account is disabled. Ask your manager.'); return; }
    if (u.companyId && !company(u.companyId)?.active) { setError('This company is paused. Contact Al Masar.'); return; }
    dispatch({ type: 'auth/login', userId: u.id });
  };

  return (
    <div className={s.page}>
      <div className={s.box}>
        <div className={s.brand}><span className={s.logo}>M</span>MASAR <b>RENT</b></div>
        <h1>Sign in</h1>
        <form onSubmit={(e) => { e.preventDefault(); signIn(state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())); }}>
          <label className={s.field}><span>Email</span>
            <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} placeholder="name@company.qa" autoComplete="username" />
          </label>
          {error && <p className={s.error} role="alert">{error}</p>}
          <button type="submit" className={s.submit}><LogIn size={18} />Continue</button>
        </form>
        <p className={s.demoNote}>Demo version: no password yet. Or tap an account to try each role:</p>
        <ul className={s.accounts}>
          {state.users.filter((u) => u.companyId === null || u.companyId === 1).map((u) => (
            <li key={u.id}>
              <button type="button" onClick={() => signIn(u)} disabled={!u.active}>
                <span className={`${s.avatar} ${s[u.role]}`}>{u.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                <span className={s.who}><b>{u.name}</b><small>{u.email}</small></span>
                <span className={`${s.role} ${s[u.role]}`}>{ROLES[u.role].label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
