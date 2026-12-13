import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, useStore } from '../lib/store.jsx';
import { fmtDay } from '../lib/money.js';
import { PageHead, Card, Stat, Pill, Button, Modal, Field, Bar, Empty } from '../components/ui.jsx';
import t from '../components/table.module.css';
import s from './Companies.module.css';

const PLANS = { Basic: 20, Pro: 50, Enterprise: 200 };

export default function Companies() {
  const { notify } = useStore();
  const [list, setList] = useState(null);
  const [adding, setAdding] = useState(false);
  const load = useCallback(() => api('/admin/companies').then(setList).catch((e) => notify(e.message, 'bad')), [notify]);
  useEffect(() => { load(); }, [load]);

  const update = async (c, changes) => {
    try { await api(`/admin/companies/${c.id}`, { method: 'PATCH', body: changes }); notify('Saved'); load(); } catch (e) { notify(e.message, 'bad'); }
  };
  const rows = list || [];

  return (
    <>
      <PageHead title="Rental companies" subtitle="Super admin · all companies using Masar Rent">
        <Button variant="yellow" icon={Plus} onClick={() => setAdding(true)}>Add company</Button>
      </PageHead>
      <div className={s.stats}>
        <Stat label="Companies" value={rows.length} />
        <Stat label="Active" value={rows.filter((c) => c.active).length} tone="ok" />
        <Stat label="Cars on platform" value={rows.reduce((x, c) => x + c.carsUsed, 0)} />
        <Stat label="Users" value={rows.reduce((x, c) => x + c.users, 0)} />
      </div>
      <Card>
        {list === null ? <Empty>Loading…</Empty> : rows.length === 0 ? <Empty>No companies yet. Add the first one.</Empty> : (
          <div className={t.wrap}>
            <table className={`${t.table} ${t.stack}`}>
              <thead><tr><th>Company</th><th>Owner</th><th>Plan</th><th>Cars</th><th>Users</th><th>Joined</th><th>Status</th><th /></tr></thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td data-label="Company"><b>{c.name}</b><span className={t.sub}>{c.city}</span></td>
                    <td data-label="Owner">{c.owner || '—'}</td>
                    <td data-label="Plan">
                      <select className={s.plan} value={c.plan} onChange={(e) => update(c, { plan: e.target.value })} aria-label={`Plan for ${c.name}`}>
                        {Object.keys(PLANS).map((p) => <option key={p}>{p}</option>)}
                      </select>
                    </td>
                    <td data-label="Cars"><Bar value={c.carsUsed} max={c.carLimit} tone={c.carsUsed / c.carLimit > 0.8 ? 'warn' : 'ok'} /> {c.carsUsed}/{c.carLimit}</td>
                    <td data-label="Users">{c.users}</td>
                    <td data-label="Joined">{fmtDay(c.joined)}</td>
                    <td data-label="Status"><Pill status={c.active ? 'active' : 'blocked'}>{c.active ? 'Active' : 'Paused'}</Pill></td>
                    <td data-label=""><Button className={s.small} variant={c.active ? 'danger' : 'secondary'} onClick={() => update(c, { active: !c.active })}>{c.active ? 'Pause' : 'Activate'}</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {adding && <AddCompany onClose={() => setAdding(false)} onSaved={() => { setAdding(false); load(); }} />}
    </>
  );
}

function AddCompany({ onClose, onSaved }) {
  const { notify } = useStore();
  const [f, setF] = useState({ name: '', city: 'Doha', plan: 'Basic', ownerName: '', ownerEmail: '', demo: false });
  const [error, setError] = useState('');
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); setError(''); };
  const save = async () => {
    try {
      await api('/admin/companies', { method: 'POST', body: f });
      notify(`Company created. Invite sent to ${f.ownerEmail}`);
      onSaved();
    } catch (e) { setError(e.message); }
  };
  return (
    <Modal title="Add rental company" onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Create company</Button></>}>
      <div className={s.form}>
        <Field label="Company name" full><input value={f.name} onChange={set('name')} /></Field>
        <Field label="City"><input value={f.city} onChange={set('city')} /></Field>
        <Field label="Plan"><select value={f.plan} onChange={set('plan')}>{Object.entries(PLANS).map(([p, n]) => <option key={p} value={p}>{p} (up to {n} cars)</option>)}</select></Field>
        <Field label="Owner name"><input value={f.ownerName} onChange={set('ownerName')} /></Field>
        <Field label="Owner email"><input type="email" value={f.ownerEmail} onChange={set('ownerEmail')} /></Field>
      </div>
      <label className={s.check}><input type="checkbox" checked={f.demo} onChange={set('demo')} /> Fill with sample cars and contracts (for demos)</label>
      {error && <p className={s.error} role="alert">{error}</p>}
      <p className={s.hint}>The owner gets an email to set their password, then adds their own staff.</p>
    </Modal>
  );
}
