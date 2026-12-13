import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, LogIn } from 'lucide-react';
import { useStore, useLookups, useCan } from '../lib/store.jsx';
import { calcCharges, fmtDate, fmtMoney, rentalDays } from '../lib/money.js';
import { PageHead, Card, Pill, Button, Modal, Field, Empty } from '../components/ui.jsx';
import t from '../components/table.module.css';
import s from './Contracts.module.css';

const hashParams = () => new URLSearchParams(window.location.hash.split('?')[1] || '');
const toLocal = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
const fromLocal = (v) => new Date(v).toISOString();

export default function Contracts() {
  const { state } = useStore();
  const { carName, renter, isOverdue } = useLookups();
  const [tab, setTab] = useState('open');
  const [q, setQ] = useState('');
  const [showNew, setShowNew] = useState(null);
  const [checkinId, setCheckinId] = useState(null);
  const can = useCan();

  // Links from other pages: #/contracts?new=1&car=2 or #/contracts?open=C-1042
  useEffect(() => {
    const p = hashParams();
    if (p.get('new') && can('contract.add')) setShowNew({ carId: Number(p.get('car')) || '' });
    if (p.get('open') && can('contract.checkin')) setCheckinId(p.get('open'));
    if (p.toString()) history.replaceState(null, '', '#/contracts');
  }, []);

  const list = useMemo(() => state.contracts.filter((c) => {
    const tabOk = tab === 'all' || (tab === 'overdue' ? isOverdue(c) : c.status === tab);
    const text = `${c.id} ${carName(c.carId)} ${renter(c.renterId)?.name}`.toLowerCase();
    return tabOk && text.includes(q.toLowerCase());
  }), [state.contracts, tab, q, isOverdue, carName, renter]);

  const tabs = [['open', 'Open'], ['overdue', 'Overdue'], ['closed', 'Closed'], ['all', 'All']];
  const tabCount = (k) => state.contracts.filter((c) => (k === 'all' || (k === 'overdue' ? isOverdue(c) : c.status === k))).length;

  return (
    <>
      <PageHead title="Contracts" subtitle="Create rentals and check cars back in">
        {can('contract.add') && <Button variant="yellow" icon={Plus} onClick={() => setShowNew({ carId: '' })}>New contract</Button>}
      </PageHead>
      <Card>
        <div className={t.toolbar}>
          <div className={t.chips} role="tablist">
            {tabs.map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={`${t.chip} ${tab === k ? t.on : ''}`} onClick={() => setTab(k)}>{label}<b>{tabCount(k)}</b></button>
            ))}
          </div>
          <label className={t.search}><Search size={16} aria-hidden="true" /><input placeholder="Contract, car or renter" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search contracts" /></label>
        </div>
        {list.length === 0 ? <Empty>No contracts here</Empty> : (
          <div className={t.wrap}>
            <table className={`${t.table} ${t.stack}`}>
              <thead><tr><th>Contract</th><th>Car</th><th>Renter</th><th>Start</th><th>End</th><th className={t.num}>Rate</th><th>Status</th><th /></tr></thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id}>
                    <td data-label="Contract"><b>{c.id}</b></td>
                    <td data-label="Car">{carName(c.carId)}</td>
                    <td data-label="Renter">{renter(c.renterId)?.name}</td>
                    <td data-label="Start">{fmtDate(c.start)}</td>
                    <td data-label="End">{fmtDate(c.end)}</td>
                    <td data-label="Rate" className={t.num}>{fmtMoney(c.dailyRate)}</td>
                    <td data-label="Status"><Pill status={isOverdue(c) ? 'overdue' : c.status} /></td>
                    <td data-label="">{c.status === 'open' && can('contract.checkin')
                      ? <Button variant="primary" icon={LogIn} className={s.small} onClick={() => setCheckinId(c.id)}>Check in</Button>
                      : <span className={t.sub}>{c.invoiceId || ''}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {showNew && <NewContract preset={showNew} onClose={() => setShowNew(null)} onDone={() => { setShowNew(null); setTab('open'); }} />}
      {checkinId && <CheckIn id={checkinId} onClose={() => setCheckinId(null)} />}
    </>
  );
}

function NewContract({ preset, onClose, onDone }) {
  const { state, dispatch } = useStore();
  const available = state.cars.filter((c) => c.status === 'available');
  const renters = state.renters.filter((r) => !r.blocked);
  const start = new Date(); start.setMinutes(0, 0, 0); start.setHours(start.getHours() + 1);
  const end = new Date(start); end.setDate(end.getDate() + 3);
  const [form, setForm] = useState({ carId: preset.carId || '', renterId: '', start: toLocal(start), end: toLocal(end), deposit: 500 });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const car = state.cars.find((c) => c.id === Number(form.carId));
  const r = state.renters.find((x) => x.id === Number(form.renterId));
  const days = form.start && form.end ? rentalDays(form.start, form.end) : 0;

  const save = async () => {
    const e = {};
    if (!car) e.carId = 'Choose a car';
    if (!r) e.renterId = 'Choose a renter';
    if (r && new Date(r.licenseUntil) < new Date(form.end)) e.renterId = 'Driving license expires before the return date';
    if (new Date(form.end) <= new Date(form.start)) e.end = 'Return must be after pick-up';
    setErrors(e);
    if (Object.keys(e).length) return;
    const res = await dispatch({ type: 'contract/create', payload: { carId: car.id, renterId: r.id, start: fromLocal(form.start), end: fromLocal(form.end), deposit: Number(form.deposit) } });
    if (res.ok) onDone();
  };

  return (
    <Modal title="New contract" onClose={onClose} wide
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Create contract</Button></>}>
      <div className={s.form}>
        <Field label="Car" error={errors.carId}>
          <select value={form.carId} onChange={set('carId')}>
            <option value="">Select an available car</option>
            {available.map((c) => <option key={c.id} value={c.id}>{c.plate} · {c.make} {c.model} · {c.dailyRate}/day</option>)}
          </select>
        </Field>
        <Field label="Renter" error={errors.renterId}>
          <select value={form.renterId} onChange={set('renterId')}>
            <option value="">Select a renter</option>
            {renters.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.phone}</option>)}
          </select>
        </Field>
        <Field label="Pick-up"><input type="datetime-local" value={form.start} onChange={set('start')} /></Field>
        <Field label="Return" error={errors.end}><input type="datetime-local" value={form.end} onChange={set('end')} /></Field>
        <Field label="Deposit (QAR)"><input type="number" min="0" step="50" value={form.deposit} onChange={set('deposit')} /></Field>
      </div>
      {car && (
        <div className={s.summary}>
          <h3>Filled from the tracker</h3>
          <div className={s.auto}>
            <span>Odometer out<b>{car.odometer.toLocaleString()} km</b></span>
            <span>Fuel out<b>{car.fuel}%</b></span>
            <span>Included km<b>{(days * car.kmPerDay).toLocaleString()} km</b></span>
            <span>Estimated rent<b>{fmtMoney(days * car.dailyRate)}</b></span>
          </div>
        </div>
      )}
    </Modal>
  );
}

function CheckIn({ id, onClose }) {
  const { state, dispatch } = useStore();
  const { carName, renter } = useLookups();
  const k = state.contracts.find((c) => c.id === id);
  const car = state.cars.find((c) => c.id === k?.carId);
  const [form, setForm] = useState({ odoIn: car?.odometer ?? 0, fuelIn: car?.fuel ?? 100, returnedAt: toLocal(new Date()), damage: '', damageNote: '' });
  if (!k || k.status !== 'open') return null;
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const ret = { odoIn: Number(form.odoIn), fuelIn: Number(form.fuelIn), returnedAt: fromLocal(form.returnedAt) };
  const calc = calcCharges(k, ret, state.rates);
  const damage = Number(form.damage) || 0;
  const total = calc.total + damage;
  const invalid = ret.odoIn < k.odoOut;

  const save = async () => {
    if (invalid) return;
    const res = await dispatch({ type: 'contract/checkin', payload: { contractId: k.id, ...ret, damage: { amount: damage, note: form.damageNote } } });
    if (res.ok) onClose();
  };

  return (
    <Modal title={`Check in ${k.id}`} onClose={onClose} wide
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={invalid} onClick={save}>Close contract and make invoice</Button></>}>
      <p className={s.lead}>{carName(k.carId)} · {renter(k.renterId)?.name} · due {fmtDate(k.end)}</p>
      <div className={s.form}>
        <Field label="Odometer now (km)" error={invalid ? `Must be at least ${k.odoOut.toLocaleString()}` : null}><input type="number" value={form.odoIn} onChange={set('odoIn')} /></Field>
        <Field label={`Fuel now: ${form.fuelIn}%`}><input type="range" min="0" max="100" step="5" value={form.fuelIn} onChange={set('fuelIn')} /></Field>
        <Field label="Returned at"><input type="datetime-local" value={form.returnedAt} onChange={set('returnedAt')} /></Field>
        <Field label="Damage charge (QAR)"><input type="number" min="0" value={form.damage} onChange={set('damage')} placeholder="0" /></Field>
        <Field label="Damage note" full><input value={form.damageNote} onChange={set('damageNote')} placeholder="For example: scratch on rear bumper" /></Field>
      </div>
      <div className={s.summary}>
        <h3>Charges</h3>
        <div className={s.auto}>
          <span>Km driven<b>{calc.kmUsed.toLocaleString()} / {calc.kmIncluded.toLocaleString()}</b></span>
          <span>Late<b>{calc.lateHours} h</b></span>
          <span>Fuel used<b>{k.fuelOut - ret.fuelIn > 0 ? `${k.fuelOut - ret.fuelIn}%` : 'None'}</b></span>
        </div>
        <table className={s.lines}>
          <tbody>
            {calc.lines.map(([label, v]) => <tr key={label}><td>{label}</td><td>{fmtMoney(v)}</td></tr>)}
            {damage > 0 && <tr><td>Damage</td><td>{fmtMoney(damage)}</td></tr>}
            <tr className={s.total}><td>Total</td><td>{fmtMoney(total)}</td></tr>
            <tr><td>Deposit held</td><td>{fmtMoney(k.deposit)}</td></tr>
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
