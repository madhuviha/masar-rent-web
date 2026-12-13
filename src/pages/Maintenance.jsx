import { Check } from 'lucide-react';
import { useStore, useLookups, useCan } from '../lib/store.jsx';
import { fmtDay, fmtMoney } from '../lib/money.js';
import { PageHead, Card, Pill, Button, Bar, Empty } from '../components/ui.jsx';
import t from '../components/table.module.css';
import s from './Maintenance.module.css';

const daysLeft = (iso) => Math.ceil((new Date(iso) - new Date()) / 86400000);

export default function Maintenance() {
  const { state, dispatch } = useStore();
  const { carName } = useLookups();
  const can = useCan();
  const jobs = [...state.maintenance].sort((a, b) => (a.status === 'done') - (b.status === 'done') || new Date(a.due) - new Date(b.due));

  // Documents expiring in the next 30 days
  const docs = state.cars.flatMap((c) => [['Insurance', c.insuranceUntil], ['Istimara', c.istimaraUntil]]
    .map(([type, until]) => ({ car: c, type, until, days: daysLeft(until) })))
    .filter((d) => d.days <= 30).sort((a, b) => a.days - b.days);

  return (
    <>
      <PageHead title="Maintenance" subtitle="Service, repairs and document renewals" />
      <div className={s.grid}>
        <Card title="Jobs">
          {jobs.length === 0 ? <Empty>No jobs</Empty> : (
            <div className={t.wrap}>
              <table className={`${t.table} ${t.stack}`}>
                <thead><tr><th>Car</th><th>Job</th><th>Due</th><th className={t.num}>Cost</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {jobs.map((m) => (
                    <tr key={m.id} className={m.status === 'done' ? s.done : ''}>
                      <td data-label="Car">{carName(m.carId)}</td>
                      <td data-label="Job">{m.type}</td>
                      <td data-label="Due">{fmtDay(m.due)}</td>
                      <td data-label="Cost" className={t.num}>{fmtMoney(m.cost)}</td>
                      <td data-label="Status"><Pill status={m.status} /></td>
                      <td data-label="">{m.status !== 'done' && can('maintenance.done') && <Button className={s.small} icon={Check} onClick={() => dispatch({ type: 'maintenance/done', id: m.id })}>Done</Button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <div className={s.side}>
          <Card title="Service by km">
            <ul className={s.km}>
              {state.cars.map((c) => {
                const left = c.nextServiceKm - c.odometer;
                return (
                  <li key={c.id}>
                    <span>{c.plate} {c.model}</span>
                    <Bar value={Math.max(0, 5000 - left)} max={5000} tone={left <= 0 ? 'bad' : left < 1000 ? 'warn' : 'ok'} />
                    <b className={left <= 0 ? s.bad : ''}>{left <= 0 ? 'Due' : `${left.toLocaleString()} km`}</b>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card title="Documents expiring" extra="Next 30 days">
            {docs.length === 0 ? <Empty>Nothing expiring soon</Empty> : (
              <ul className={s.docs}>
                {docs.map((d) => (
                  <li key={`${d.car.id}${d.type}`}><span><b>{d.type}</b> · {d.car.plate} {d.car.model}</span><Pill status={d.days <= 10 ? 'overdue' : 'maintenance'}>{d.days} days</Pill></li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
