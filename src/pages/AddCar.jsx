import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { Modal, Field, Button } from '../components/ui.jsx';
import s from './Contracts.module.css';

const year = new Date().getFullYear();
const blank = { make: '', model: '', plate: '', year, category: 'Sedan', dailyRate: 150, kmPerDay: 200, fuel: 100, odometer: 0, nextServiceKm: 5000, insuranceUntil: '', istimaraUntil: '', imei: '' };

export default function AddCar({ onClose }) {
  const { state, dispatch } = useStore();
  const [f, setF] = useState(blank);
  const [err, setErr] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async () => {
    const e = {};
    if (!f.make.trim()) e.make = 'Enter the make';
    if (!f.model.trim()) e.model = 'Enter the model';
    if (!/^\d{1,6}$/.test(f.plate)) e.plate = 'Plate is 1 to 6 digits';
    else if (state.cars.some((c) => c.plate === f.plate)) e.plate = 'This plate already exists';
    if (Number(f.dailyRate) <= 0) e.dailyRate = 'Enter the daily rate';
    if (!f.insuranceUntil) e.insuranceUntil = 'Enter the date';
    if (!f.istimaraUntil) e.istimaraUntil = 'Enter the date';
    if (f.imei && !/^\d{15}$/.test(f.imei)) e.imei = 'IMEI has 15 digits';
    setErr(e);
    if (Object.keys(e).length) return;
    const n = (k) => Number(f[k]);
    const r = await dispatch({ type: 'car/add', payload: {
      ...f, make: f.make.trim(), model: f.model.trim(),
      year: n('year'), dailyRate: n('dailyRate'), kmPerDay: n('kmPerDay'), fuel: n('fuel'),
      odometer: n('odometer'), nextServiceKm: n('nextServiceKm'),
      insuranceUntil: new Date(f.insuranceUntil).toISOString(), istimaraUntil: new Date(f.istimaraUntil).toISOString(),
    } });
    if (r.ok) onClose();
  };

  return (
    <Modal title="Add car" onClose={onClose} wide
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save car</Button></>}>
      <div className={s.form}>
        <Field label="Make" error={err.make}><input value={f.make} onChange={set('make')} placeholder="Toyota" /></Field>
        <Field label="Model" error={err.model}><input value={f.model} onChange={set('model')} placeholder="Camry" /></Field>
        <Field label="Plate number" error={err.plate}><input value={f.plate} onChange={set('plate')} inputMode="numeric" /></Field>
        <Field label="Year"><input type="number" value={f.year} onChange={set('year')} /></Field>
        <Field label="Category">
          <select value={f.category} onChange={set('category')}>{['Economy', 'Sedan', 'SUV', 'Luxury', 'Van', 'Pickup'].map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        <Field label="Daily rate (QAR)" error={err.dailyRate}><input type="number" min="0" value={f.dailyRate} onChange={set('dailyRate')} /></Field>
        <Field label="Km included per day"><input type="number" min="0" value={f.kmPerDay} onChange={set('kmPerDay')} /></Field>
        <Field label="Odometer now (km)"><input type="number" min="0" value={f.odometer} onChange={set('odometer')} /></Field>
        <Field label="Next service at (km)"><input type="number" min="0" value={f.nextServiceKm} onChange={set('nextServiceKm')} /></Field>
        <Field label={`Fuel now: ${f.fuel}%`}><input type="range" min="0" max="100" step="5" value={f.fuel} onChange={set('fuel')} /></Field>
        <Field label="Insurance valid until" error={err.insuranceUntil}><input type="date" value={f.insuranceUntil} onChange={set('insuranceUntil')} /></Field>
        <Field label="Istimara valid until" error={err.istimaraUntil}><input type="date" value={f.istimaraUntil} onChange={set('istimaraUntil')} /></Field>
        <Field label="GPS tracker IMEI (optional)" error={err.imei} full><input value={f.imei} onChange={set('imei')} inputMode="numeric" maxLength={15} placeholder="15 digits, to link the car to its tracker" /></Field>
      </div>
    </Modal>
  );
}
