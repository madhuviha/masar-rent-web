import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useStore, useSession } from '../lib/store.jsx';
import { ROLES, COMPANY_ROLES } from '../lib/roles.js';
import { PageHead, Card, Pill, Button, Modal, Field, Empty } from '../components/ui.jsx';
import t from '../components/table.module.css';
import s from './Users.module.css';

// all = super admin view of every user on the platform
export default function Users({ all = false }) {
  const { state, dispatch } = useStore();
  const { user: me, company } = useSession();
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null);
  const companyName = (id) => state.companies.find((c) => c.id === id)?.name || 'Al Masar (platform)';

  const list = state.users.filter((u) => (all || u.companyId === me.companyId)
    && `${u.name} ${u.email} ${companyName(u.companyId)}`.toLowerCase().includes(q.toLowerCase()));
  // A manager cannot change owners; nobody can disable themselves
  const canEdit = (u) => u.id !== me.id && (me.role === 'superadmin' || me.role === 'owner' || u.role !== 'owner');

  return (
    <>
      <PageHead title={all ? 'All users' : 'Users'} subtitle={all ? 'Every account on the platform' : `People who can sign in to ${company?.name}`}>
        {!all && <Button variant="yellow" icon={Plus} onClick={() => setEditing({})}>Add user</Button>}
      </PageHead>

      {!all && (
        <div className={s.roles}>
          {COMPANY_ROLES.map((r) => (
            <div key={r} className={s.roleCard}>
              <b>{ROLES[r].label}</b><span>{ROLES[r].desc}</span>
              <em>{((n) => `${n} user${n === 1 ? '' : 's'}`)(state.users.filter((u) => u.companyId === me.companyId && u.role === r).length)}</em>
            </div>
          ))}
        </div>
      )}

      <Card>
        <div className={t.toolbar}>
          <label className={t.search}><Search size={16} aria-hidden="true" /><input placeholder="Name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search users" /></label>
        </div>
        {list.length === 0 ? <Empty>No users found</Empty> : (
          <div className={t.wrap}>
            <table className={`${t.table} ${t.stack}`}>
              <thead><tr><th>Name</th><th>Email</th>{all && <th>Company</th>}<th>Role</th><th>Status</th><th /></tr></thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id}>
                    <td data-label="Name"><b>{u.name}</b>{u.id === me.id && <span className={t.sub}>You</span>}</td>
                    <td data-label="Email">{u.email}</td>
                    {all && <td data-label="Company">{companyName(u.companyId)}</td>}
                    <td data-label="Role"><span className={`${s.role} ${s[u.role]}`}>{ROLES[u.role].label}</span></td>
                    <td data-label="Status"><Pill status={u.active ? 'active' : 'blocked'}>{u.active ? 'Active' : 'Disabled'}</Pill></td>
                    <td data-label="">
                      {canEdit(u) && (
                        <div className={s.actions}>
                          {!all && <Button className={s.small} onClick={() => setEditing(u)}>Edit</Button>}
                          <Button className={s.small} variant={u.active ? 'danger' : 'secondary'} onClick={() => dispatch({ type: 'user/update', id: u.id, changes: { active: !u.active } })}>{u.active ? 'Disable' : 'Enable'}</Button>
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
      {editing && <UserForm user={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function UserForm({ user, onClose }) {
  const { state, dispatch } = useStore();
  const { user: me } = useSession();
  const isNew = !user.id;
  const [f, setF] = useState({ name: user.name || '', email: user.email || '', role: user.role || 'staff' });
  const [err, setErr] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  // Only an owner can make another owner
  const roles = COMPANY_ROLES.filter((r) => r !== 'owner' || me.role === 'owner');

  const save = () => {
    const e = {};
    if (f.name.trim().length < 2) e.name = 'Enter the name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email';
    else if (state.users.some((u) => u.id !== user.id && u.email.toLowerCase() === f.email.trim().toLowerCase())) e.email = 'This email is already used';
    setErr(e);
    if (Object.keys(e).length) return;
    const data = { name: f.name.trim(), email: f.email.trim().toLowerCase(), role: f.role };
    if (isNew) dispatch({ type: 'user/add', payload: { ...data, companyId: me.companyId } });
    else dispatch({ type: 'user/update', id: user.id, changes: data });
    onClose();
  };

  return (
    <Modal title={isNew ? 'Add user' : `Edit ${user.name}`} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{isNew ? 'Add user' : 'Save'}</Button></>}>
      <div className={s.form}>
        <Field label="Full name" error={err.name}><input value={f.name} onChange={set('name')} /></Field>
        <Field label="Email (used to sign in)" error={err.email}><input type="email" value={f.email} onChange={set('email')} /></Field>
      </div>
      <p className={s.pick}>Role</p>
      <div className={s.rolePick}>
        {roles.map((r) => (
          <label key={r} className={f.role === r ? s.on : ''}>
            <input type="radio" name="role" value={r} checked={f.role === r} onChange={set('role')} />
            <b>{ROLES[r].label}</b><span>{ROLES[r].desc}</span>
          </label>
        ))}
      </div>
      {isNew && <p className={s.hint}>In the live version the user gets an email to set their own password.</p>}
    </Modal>
  );
}
