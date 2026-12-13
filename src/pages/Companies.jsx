import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { fmtDay } from '../lib/money.js';
import { PageHead, Card, Stat, Pill, Button, Modal, Field, Bar } from '../components/ui.jsx';
import t from '../components/table.module.css';
import s from './Companies.module.css';

const PLANS = { Basic: 20, Pro: 50, Enterprise: 200 };

export default function Companies() {
  const { state, dispatch } = useStore();
  const [adding, setAdding] = useState(false);
  const owner = (id) => state.users.find((u) => u.companyId === id && u.role === 'owner');
  const active = state.companies.filter((c) => c.active);

  return (
    <>
      <PageHead title="Rental companies" subtitle="Super admin · all companies using Masar Rent">
        <Button variant="yellow" icon={Plus} onClick={() => setAdding(true)}>Add company</Button>
      </PageHead>
      <div className={s.stats}>
        <Stat label="Companies" value={state.companies.length} />
        <Stat label="Active" value={active.length} tone="ok" />
        <Stat label="Cars on platform" value={state.companies.reduce((x, c) => x + c.carsUsed, 0)} />
        <Stat label="Users" value={state.users.filter((u) => u.companyId).length} />
      </div>
      <Card>
        <div className={t.wrap}>
          <table className={`${t.table} ${t.stack}`}>
            <thead><tr><th>Company</th><th>Owner</th><th>Plan</th><th>Cars</th><th>Joined</th><th>Status</th><th /></tr></thead>
            <tbody>
              {state.companies.map((c) => (
                <tr key={c.id}>
                  <td data-label="Company"><b>{c.name}</b><span className={t.sub}>{c.city}</span></td>
                  <td data-label="Owner">{owner(c.id)?.name}<span className={t.sub}>{owner(c.id)?.email}</span></td>
                  <td data-label="Plan">
                    <select className={s.plan} value={c.plan} onChange={(e) => dispatch({ type: 'company/update', id: c.id, changes: { plan: e.target.value, carLimit: PLANS[e.target.value] } })} aria-label={`Plan for ${c.name}`}>
                      {Object.keys(PLANS).map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </td>
                  <td data-label="Cars"><Bar value={c.carsUsed} max={c.carLimit} tone={c.carsUsed / c.carLimit > 0.8 ? 'warn' : 'ok'} /> {c.carsUsed}/{c.carLimit}</td>
                  <td data-label="Joined">{fmtDay(c.joined)}</td>
                  <td data-label="Status"><Pill status={c.active ? 'active' : 'blocked'}>{c.active ? 'Active' : 'Paused'}</Pill></td>
                  <td data-label=""><Button className={s.small} variant={c.active ? 'danger' : 'secondary'} onClick={() => dispatch({ type: 'company/update', id: c.id, changes: { active: !c.active } })}>{c.active ? 'Pause' : 'Activate'}</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {adding && <AddCompany onClose={() => setAdding(false)} />}
    </>
  );
}

function AddCompany({ onClose }) {
  const { state, dispatch } = useStore();
  const [f, setF] = useState({ name: '', city: 'Doha', plan: 'Basic', ownerName: '', ownerEmail: '' });
  const [err, setErr] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = () => {
    const e = {};
    if (f.name.trim().length < 2) e.name = 'Enter the company name';
    if (f.ownerName.trim().length < 2) e.ownerName = 'Enter the owner name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.ownerEmail.trim())) e.ownerEmail = 'Enter a valid email';
    else if (state.users.some((u) => u.email.toLowerCase() === f.ownerEmail.trim().toLowerCase())) e.ownerEmail = 'This email is already used';
    setErr(e);
    if (Object.keys(e).length) return;
    dispatch({ type: 'company/add', payload: { name: f.name.trim(), city: f.city.trim(), plan: f.plan, carLimit: PLANS[f.plan], owner: { name: f.ownerName.trim(), email: f.ownerEmail.trim().toLowerCase() } } });
    onClose();
  };
  return (
    <Modal title="Add rental company" onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Create company</Button></>}>
      <div className={s.form}>
        <Field label="Company name" error={err.name} full><input value={f.name} onChange={set('name')} /></Field>
        <Field label="City"><input value={f.city} onChange={set('city')} /></Field>
        <Field label="Plan"><select value={f.plan} onChange={set('plan')}>{Object.entries(PLANS).map(([p, n]) => <option key={p} value={p}>{p} (up to {n} cars)</option>)}</select></Field>
        <Field label="Owner name" error={err.ownerName}><input value={f.ownerName} onChange={set('ownerName')} /></Field>
        <Field label="Owner email" error={err.ownerEmail}><input type="email" value={f.ownerEmail} onChange={set('ownerEmail')} /></Field>
      </div>
      <p className={s.hint}>The owner account is created with the company. The owner then adds their own staff.</p>
    </Modal>
  );
}
