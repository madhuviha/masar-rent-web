import { useMemo, useState } from 'react';
import { Search, Gauge, Fuel, Lock, Unlock } from 'lucide-react';
import { useStore, useLookups, useCan } from '../lib/store.jsx';
import { PageHead, Pill, Bar, Button } from '../components/ui.jsx';
import FleetMap from '../components/FleetMap.jsx';
import t from '../components/table.module.css';
import s from './LiveMap.module.css';

const FILTERS = ['all', 'rented', 'available', 'overdue', 'maintenance'];

export default function LiveMap() {
  const { state, dispatch } = useStore();
  const { statusOf, openContract, renter } = useLookups();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const can = useCan();

  const list = useMemo(() => state.cars.filter((c) => (filter === 'all' || statusOf(c) === filter)
    && `${c.make} ${c.model} ${c.plate}`.toLowerCase().includes(q.toLowerCase())), [state.cars, filter, q, statusOf]);
  const sel = state.cars.find((c) => c.id === selectedId);
  const k = sel && openContract(sel.id);

  return (
    <>
      <PageHead title="Live map" subtitle="All cars in real time. Tap a car to see details." />
      <div className={s.layout}>
        <aside className={s.side}>
          <label className={t.search}><Search size={16} aria-hidden="true" /><input placeholder="Plate or model" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search cars" /></label>
          <div className={t.chips}>
            {FILTERS.map((f) => (
              <button key={f} type="button" className={`${t.chip} ${filter === f ? t.on : ''}`} onClick={() => setFilter(f)}>
                {f[0].toUpperCase() + f.slice(1)}<b>{f === 'all' ? state.cars.length : state.cars.filter((c) => statusOf(c) === f).length}</b>
              </button>
            ))}
          </div>
          <ul className={s.list}>
            {list.map((c) => (
              <li key={c.id}>
                <button type="button" className={c.id === selectedId ? s.sel : ''} onClick={() => setSelectedId(c.id)}>
                  <span><b>{c.plate}</b> {c.make} {c.model}<small>{c.speed > 0 ? `${c.speed} km/h · moving` : 'Parked'}</small></span>
                  <Pill status={statusOf(c)} />
                </button>
              </li>
            ))}
            {list.length === 0 && <li className={s.none}>No cars match</li>}
          </ul>
        </aside>

        <div className={s.mapBox}>
          <FleetMap cars={list} statusOf={statusOf} selectedId={selectedId} onSelect={setSelectedId} height="100%" />
          {sel && (
            <div className={s.panel}>
              <div className={s.panelHead}>
                <div><b>{sel.make} {sel.model}</b><span>Plate {sel.plate} · {sel.year}</span></div>
                <Pill status={statusOf(sel)} />
              </div>
              <dl className={s.facts}>
                <div><dt><Gauge size={14} /> Speed</dt><dd>{sel.speed} km/h</dd></div>
                <div><dt><Fuel size={14} /> Fuel</dt><dd><Bar value={sel.fuel} tone={sel.fuel < 25 ? 'bad' : 'ok'} /> {sel.fuel}%</dd></div>
                <div><dt>Odometer</dt><dd>{sel.odometer.toLocaleString()} km</dd></div>
                {k && <div><dt>Renter</dt><dd>{renter(k.renterId)?.name} · {k.id}</dd></div>}
              </dl>
              <div className={s.panelActions}>
                {can('car.block') && <Button variant={sel.blocked ? 'secondary' : 'danger'} icon={sel.blocked ? Unlock : Lock} onClick={() => dispatch({ type: 'car/immobilize', id: sel.id })}>
                  {sel.blocked ? 'Allow engine start' : 'Block engine start'}
                </Button>}
                <Button onClick={() => setSelectedId(null)}>Close</Button>
              </div>
              <p className={s.note}>Engine block only works when the car is stopped.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
