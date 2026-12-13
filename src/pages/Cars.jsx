import { useMemo, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import AddCar from './AddCar.jsx';
import { useStore, useLookups, useCan } from '../lib/store.jsx';
import { fmtDay, fmtMoney } from '../lib/money.js';
import { PageHead, Card, Pill, Bar, Modal, Button } from '../components/ui.jsx';
import t from '../components/table.module.css';
import s from './Cars.module.css';

const FILTERS = ['all', 'available', 'rented', 'overdue', 'maintenance'];
const daysLeft = (iso) => Math.ceil((new Date(iso) - new Date()) / 86400000);

export default function Cars({ go }) {
  const { state } = useStore();
  const { statusOf, openContract, renter } = useLookups();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [category, setCategory] = useState('all');
  const [openId, setOpenId] = useState(null);
  const [adding, setAdding] = useState(false);
  const can = useCan();
  const categories = ['all', ...new Set(state.cars.map((c) => c.category))];

  const list = useMemo(() => state.cars.filter((c) => (filter === 'all' || statusOf(c) === filter)
    && (category === 'all' || c.category === category)
    && `${c.make} ${c.model} ${c.plate}`.toLowerCase().includes(q.toLowerCase())), [state.cars, q, filter, category, statusOf]);
  const car = state.cars.find((c) => c.id === openId);
  const k = car && openContract(car.id);
  const history = car ? state.contracts.filter((c) => c.carId === car.id) : [];

  return (
    <>
      <PageHead title="Cars" subtitle={`${state.cars.length} cars in the fleet`}>
        {can('car.add') && <Button variant="yellow" icon={Plus} onClick={() => setAdding(true)}>Add car</Button>}
      </PageHead>
      {adding && <AddCar onClose={() => setAdding(false)} />}
      <Card>
        <div className={t.toolbar}>
          <label className={t.search}><Search size={16} aria-hidden="true" /><input placeholder="Search plate, make or model" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search cars" /></label>
          <select className={s.select} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            {categories.map((c) => <option key={c} value={c}>{c === 'all' ? 'All categories' : c}</option>)}
          </select>
        </div>
        <div className={`${t.chips} ${s.chips}`}>
          {FILTERS.map((f) => (
            <button key={f} type="button" className={`${t.chip} ${filter === f ? t.on : ''}`} onClick={() => setFilter(f)}>{f[0].toUpperCase() + f.slice(1)}</button>
          ))}
        </div>

        <div className={s.grid}>
          {list.map((c) => {
            const docDays = Math.min(daysLeft(c.insuranceUntil), daysLeft(c.istimaraUntil));
            return (
              <button key={c.id} type="button" className={s.car} onClick={() => setOpenId(c.id)}>
                <div className={s.top}><span className={s.plate}>{c.plate}</span><Pill status={statusOf(c)} /></div>
                <b>{c.make} {c.model}</b>
                <span className={s.meta}>{c.year} · {c.category} · {fmtMoney(c.dailyRate)}/day</span>
                <span className={s.row}><span>Fuel</span><Bar value={c.fuel} tone={c.fuel < 25 ? 'bad' : 'ok'} /></span>
                <span className={s.row}><span>Odometer</span><span>{c.odometer.toLocaleString()} km</span></span>
                {docDays <= 30 && <span className={s.warn}>Documents expire in {docDays} days</span>}
              </button>
            );
          })}
          {list.length === 0 && <p className={s.none}>No cars match your search.</p>}
        </div>
      </Card>

      {car && (
        <Modal title={`${car.make} ${car.model} · ${car.plate}`} onClose={() => setOpenId(null)} wide
          footer={<>
            <Button onClick={() => go('map')}>Show on map</Button>
            {statusOf(car) === 'available' && can('contract.add') && <Button variant="primary" onClick={() => { window.location.hash = `/contracts?new=1&car=${car.id}`; }}>Rent this car</Button>}
          </>}>
          <div className={s.detail}>
            <dl className={s.facts}>
              <div><dt>Status</dt><dd><Pill status={statusOf(car)} /></dd></div>
              <div><dt>Daily rate</dt><dd>{fmtMoney(car.dailyRate)}</dd></div>
              <div><dt>Km per day</dt><dd>{car.kmPerDay} km</dd></div>
              <div><dt>Odometer</dt><dd>{car.odometer.toLocaleString()} km</dd></div>
              <div><dt>Next service</dt><dd>{car.nextServiceKm.toLocaleString()} km {car.odometer >= car.nextServiceKm && <Pill status="overdue">Due now</Pill>}</dd></div>
              <div><dt>Insurance until</dt><dd>{fmtDay(car.insuranceUntil)}</dd></div>
              <div><dt>Istimara until</dt><dd>{fmtDay(car.istimaraUntil)}</dd></div>
              {k && <div><dt>Current renter</dt><dd>{renter(k.renterId)?.name} ({k.id})</dd></div>}
            </dl>
            <div>
              <h3 className={s.h3}>Rental history</h3>
              {history.length === 0 ? <p className={s.none}>No rentals yet.</p> : (
                <ul className={s.history}>
                  {history.map((h) => <li key={h.id}><b>{h.id}</b> {renter(h.renterId)?.name}<span>{fmtDay(h.start)} → {fmtDay(h.end)}</span><Pill status={h.status} /></li>)}
                </ul>
              )}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
