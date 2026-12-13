import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Mail } from 'lucide-react';
import { api, useStore, useSession } from '../lib/store.jsx';
import { ROLES, COMPANY_ROLES, canDo } from '../lib/roles.js';
import { fmtDate } from '../lib/money.js';
import { PageHead, Card, Pill, Button, Modal, Field, Empty } from '../components/ui.jsx';
import t from '../components/table.module.css';
import s from './Users.module.css';

// all = super admin view of every user on the platform
export default function Users({ all = false }) {
  const { notify } = useStore();
  const { user: me, company, permissions } = useSession();
  const sup = me.role === 'superadmin';
  const manage = sup || canDo(permissions, 'users.manage');
  const [users, setUsers] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => api('/users').then(setUsers).catch((e) => notify(e.message, 'bad')), [notify]);
  useEffect(() => { load(); if (sup) api('/admin/companies').then(setCompanies).catch(() => {}); }, [load, sup]);

  const update = async (u, changes) => {
    try { await api(`/users/${u.id}`, { method: 'PATCH', body: changes }); notify('Saved'); load(); } catch (e) { notify(e.message, 'bad'); }
  };
  const sendLink = async (u) => {
    try { const r = await api(`/users/${u.id}/send-reset`, { method: 'POST' }); notify(`${r.kind === 'invite' ? 'Invite' : 'Password reset'} link sent to ${u.email}`); load(); } catch (e) { notify(e.message, 'bad'); }
  };

  const list = (users || []).filter((u) => `${u.name} ${u.email} ${u.companyName || ''}`.toLowerCase().includes(q.toLowerCase()));
  const canEdit = (u) => manage && u.id !== me.id && (sup || me.role === 'owner' || u.role !== 'owner');
  const count = (r) => (users || []).filter((u) => u.role === r).length;

  return (
    <>
      <PageHead title={all ? 'All users' : 'Users'} subtitle={all ? 'Every account on the platform' : `People who can sign in to ${company?.name}`}>
        {manage && <Button variant="yellow" icon={Plus} onClick={() => setEditing({})}>{sup ? 'Add user' : 'Invite user'}</Button>}
      </PageHead>

      {!all && (
        <div className={s.roles}>
          {COMPANY_ROLES.map((r) => (
            <div key={r} className={s.roleCard}>
              <b>{ROLES[r].label}</b><span>{ROLES[r].desc}</span>
              <em>{count(r)} user{count(r) === 1 ? '' : 's'}</em>
            </div>
          ))}
        </div>
      )}

      <Card>
        <div className={t.toolbar}>
          <label className={t.search}><Search size={16} aria-hidden="true" /><input placeholder="Name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" /></label>
        </div>
        {users === null ? <Empty>Loading…</Empty> : list.length === 0 ? <Empty>No users found</Empty> : (
          <div className={t.wrap}>
            <table className={`${t.table} ${t.stack}`}>
              <thead><tr><th>Name</th>{all && <th>Company</th>}<th>Role</th><th>Status</th><th>Last sign-in</th><th /></tr></thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id}>
                    <td data-label="Name"><b>{u.name}</b>{u.id === me.id && ' (you)'}<span className={t.sub}>{u.email}</span></td>
                    {all && <td data-label="Company">{u.companyName || 'Al Masar (platform)'}</td>}
                    <td data-label="Role"><span className={`${s.role} ${s[u.role]}`}>{ROLES[u.role]?.label}</span></td>
                    <td data-label="Status">
                      {!u.active ? <Pill status="blocked">Disabled</Pill>
                        : u.locked ? <Pill status="overdue">Locked</Pill>
                          : !u.hasPassword ? <Pill status="planned">Invited</Pill>
                            : <Pill status="active">Active</Pill>}
                    </td>
                    <td data-label="Last sign-in">{u.lastLogin ? fmtDate(u.lastLogin) : '—'}</td>
                    <td data-label="">
                      {canEdit(u) && (
                        <div className={s.actions}>
                          <Button className={s.small} icon={Mail} onClick={() => sendLink(u)} title="Send a link to set a new password">{u.hasPassword ? 'Reset link' : 'Resend invite'}</Button>
                          {!all && <Button className={s.small} onClick={() => setEditing(u)}>Edit</Button>}
                          <Button className={s.small} variant={u.active ? 'danger' : 'secondary'} onClick={() => update(u, { active: !u.active })}>{u.active ? 'Disable' : 'Enable'}</Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {editing && <UserForm user={editing} all={all} companies={companies} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </>
  );
}

function UserForm({ user, all, companies, onClose, onSaved }) {
  const { notify } = useStore();
  const { user: me } = useSession();
  const isNew = !user.id;
  const [f, setF] = useState({ name: user.name || '', email: user.email || '', role: user.role || (all ? 'owner' : 'staff'), companyId: '' });
  const [error, setError] = useState('');
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setError(''); };
  const platform = all && !f.companyId;
  const roles = platform ? ['superadmin'] : COMPANY_ROLES.filter((r) => r !== 'owner' || me.role === 'owner' || me.role === 'superadmin');
  const role = roles.includes(f.role) ? f.role : roles[0];

  const save = async () => {
    try {
      if (isNew) await api('/users', { method: 'POST', body: { name: f.name, email: f.email, role, companyId: all ? f.companyId || null : undefined } });
      else await api(`/users/${user.id}`, { method: 'PATCH', body: { name: f.name, role } });
      notify(isNew ? `Invite sent to ${f.email}` : 'Saved');
      onSaved();
    } catch (e) { setError(e.message); }
  };

  return (
    <Modal title={isNew ? 'Invite user' : `Edit ${user.name}`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{isNew ? 'Send invite' : 'Save'}</Button></>}>
      <div className={s.form}>
        {all && isNew && (
          <Field label="Company">
            <select value={f.companyId} onChange={set('companyId')}>
              <option value="">Al Masar platform (super admin)</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        )}
        <Field label="Full name"><input value={f.name} onChange={set('name')} /></Field>
        <Field label="Email (used to sign in)"><input type="email" value={f.email} onChange={set('email')} disabled={!isNew} /></Field>
      </div>
      <p className={s.pick}>Role</p>
      <div className={s.rolePick}>
        {roles.map((r) => (
          <label key={r} className={role === r ? s.on : ''}>
            <input type="radio" name="role" value={r} checked={role === r} onChange={set('role')} />
            <b>{ROLES[r].label}</b><span>{ROLES[r].desc}</span>
          </label>
        ))}
      </div>
      {error && <p className={s.error} role="alert">{error}</p>}
      {isNew && <p className={s.hint}>The user gets an email with a link to set their own password. Nobody else sees it.</p>}
    </Modal>
  );
}
