import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { api, useStore, useSession } from '../lib/store.jsx';
import { ROLES } from '../lib/roles.js';
import { passwordProblems } from '../lib/password.js';
import { fmtDate } from '../lib/money.js';
import { PageHead, Card, Button } from '../components/ui.jsx';
import { PasswordInput, PasswordRules } from './Login.jsx';
import s from './Account.module.css';

export default function Account() {
  const { refresh, notify } = useStore();
  const { user, company } = useSession();
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState('');

  const save = async (e) => {
    e.preventDefault();
    if (pw !== pw2) { setError('The two new passwords are not the same'); return; }
    try {
      await api('/auth/change-password', { method: 'POST', body: { current: cur, password: pw } });
      notify('Password changed. Please sign in again.');
      await refresh();
    } catch (err) { setError(err.message); }
  };
  const ready = cur && pw2 && passwordProblems(pw, user.email).every((r) => r.ok);

  return (
    <>
      <PageHead title="My account" />
      <div className={s.grid}>
        <Card title="Profile">
          <dl className={s.facts}>
            <div><dt>Name</dt><dd>{user.name}</dd></div>
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Role</dt><dd>{ROLES[user.role]?.label}</dd></div>
            <div><dt>Company</dt><dd>{company?.name || 'Al Masar (platform)'}</dd></div>
            <div><dt>Last sign-in</dt><dd>{user.lastLogin ? fmtDate(user.lastLogin) : '—'}</dd></div>
          </dl>
          <p className={s.hint}>To change your name, email or role, ask your owner or manager.</p>
        </Card>
        <Card title="Change password">
          <form className={s.form} onSubmit={save}>
            <input type="email" value={user.email} autoComplete="username" readOnly hidden />
            <PasswordInput id="cur" label="Current password" value={cur} onChange={(e) => { setCur(e.target.value); setError(''); }} />
            <PasswordInput id="new1" label="New password" value={pw} onChange={(e) => { setPw(e.target.value); setError(''); }} autoComplete="new-password" />
            <PasswordRules password={pw} email={user.email} />
            <PasswordInput id="new2" label="Type the new password again" value={pw2} onChange={(e) => { setPw2(e.target.value); setError(''); }} autoComplete="new-password" />
            {error && <p className={s.error} role="alert">{error}</p>}
            <Button type="submit" variant="primary" icon={KeyRound} disabled={!ready}>Change password</Button>
            <p className={s.hint}>After the change you are signed out on all devices.</p>
          </form>
        </Card>
      </div>
    </>
  );
}
