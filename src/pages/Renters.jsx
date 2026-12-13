import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useStore, useCan } from '../lib/store.jsx';
import { fmtDay } from '../lib/money.js';
import { PageHead, Card, Pill, Button, Modal, Field, Empty } from '../components/ui.jsx';
import t from '../components/table.module.css';
import s from './Renters.module.css';

const blank = { name: '', phone: '+974 ', idNumber: '', nationality: '', licenseUntil: '' };

export default function Renters() {
  const { state, dispatch } = useStore();
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const can = useCan();

  const rentals = (id) => state.contracts.filter((c) => c.renterId === id).length;
  const list = state.renters.filter((r) => `${r.name} ${r.phone} ${r.idNumber}`.toLowerCase().includes(q.toLowerCase()));
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async () => {
    const e = {};
    if (form.name.trim().length < 3) e.name = 'Enter the full name';
    if (!/^\d{11}$/.test(form.idNumber)) e.idNumber = 'Qatar ID has 11 digits';
    if (form.phone.replace(/\D/g, '').length < 11) e.phone = 'Enter a full phone number';
    if (!form.licenseUntil) e.licenseUntil = 'Enter the license expiry date';
    setErrors(e);
    if (Object.keys(e).length) return;
    const r = await dispatch({ type: 'renter/add', payload: { ...form, licenseUntil: new Date(form.licenseUntil).toISOString() } });
    if (r.ok) { setForm(blank); setAdding(false); }
  };

  return (
    <>
      <PageHead title="Renters" subtitle="Customers, their ID and driving license">
        {can('renter.add') && <Button variant="yellow" icon={Plus} onClick={() => setAdding(true)}>Add renter</Button>}
      </PageHead>
      <Card>
        <div className={t.toolbar}>
          <label className={t.search}><Search size={16} aria-hidden="true" /><input placeholder="Name, phone or QID" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search renters" /></label>
        </div>
        {list.length === 0 ? <Empty>No renters found</Empty> : (
          <div className={t.wrap}>
            <table className={`${t.table} ${t.stack}`}>
              <thead><tr><th>Name</th><th>Phone</th><th>QID</th><th>License until</th><th className={t.num}>Rentals</th><th>Status</th><th /></tr></thead>
              <tbody>
                {list.map((r) => {
                  const expired = new Date(r.licenseUntil) < new Date();
                  return (
                    <tr key={r.id}>
                      <td data-label="Name"><span className={s.avatar}>{r.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span><b>{r.name}</b><span className={t.sub}>{r.nationality}</span></td>
                      <td data-label="Phone">{r.phone}</td>
                      <td data-label="QID">{r.idNumber}</td>
                      <td data-label="License until">{fmtDay(r.licenseUntil)} {expired && <Pill status="overdue">Expired</Pill>}</td>
                      <td data-label="Rentals" className={t.num}>{rentals(r.id)}</td>
                      <td data-label="Status"><Pill status={r.blocked ? 'blocked' : 'active'} /></td>
                      <td data-label="">{can('renter.block') && <Button className={s.small} variant={r.blocked ? 'secondary' : 'danger'} onClick={() => dispatch({ type: 'renter/block', id: r.id })}>{r.blocked ? 'Unblock' : 'Block'}</Button>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {adding && (
        <Modal title="Add renter" onClose={() => setAdding(false)}
          footer={<><Button onClick={() => setAdding(false)}>Cancel</Button><Button variant="primary" onClick={save}>Save renter</Button></>}>
          <div className={s.form}>
            <Field label="Full name" error={errors.name} full><input value={form.name} onChange={set('name')} /></Field>
            <Field label="Phone" error={errors.phone}><input value={form.phone} onChange={set('phone')} inputMode="tel" /></Field>
            <Field label="Qatar ID (QID)" error={errors.idNumber}><input value={form.idNumber} onChange={set('idNumber')} inputMode="numeric" maxLength={11} /></Field>
            <Field label="Nationality"><input value={form.nationality} onChange={set('nationality')} /></Field>
            <Field label="License valid until" error={errors.licenseUntil}><input type="date" value={form.licenseUntil} onChange={set('licenseUntil')} /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
