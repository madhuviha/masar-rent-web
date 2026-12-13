import { Plus } from 'lucide-react';
import { useStore, useLookups, useCan } from '../lib/store.jsx';
import { fmtDate, fmtMoney, invoiceTotal } from '../lib/money.js';
import { PageHead, Card, Stat, Pill, Button, Empty } from '../components/ui.jsx';
import FleetMap from '../components/FleetMap.jsx';
import t from '../components/table.module.css';
import s from './Dashboard.module.css';

const isToday = (iso) => new Date(iso).toDateString() === new Date().toDateString();

export default function Dashboard({ go }) {
  const { state } = useStore();
  const { carName, renter, statusOf, isOverdue } = useLookups();
  const can = useCan();
  const count = (st) => state.cars.filter((c) => statusOf(c) === st).length;
  const open = state.contracts.filter((c) => c.status === 'open');
  const returns = open.filter((c) => isToday(c.end) || isOverdue(c));
  const unpaid = state.invoices.filter((i) => !i.paid).reduce((sum, i) => sum + invoiceTotal(i), 0);
  const alerts = state.alerts.filter((a) => !a.read).slice(0, 4);

  return (
    <>
      <PageHead title="Dashboard" subtitle={`${state.company.name} · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`}>
        {can('contract.add') && <Button variant="yellow" icon={Plus} onClick={() => { window.location.hash = '/contracts?new=1'; }}>New contract</Button>}
      </PageHead>

      <div className={s.stats}>
        <Stat label="Total cars" value={state.cars.length} />
        <Stat label="Rented" value={count('rented') + count('overdue')} />
        <Stat label="Available" value={count('available')} tone="ok" />
        <Stat label="Overdue" value={count('overdue')} tone="bad" />
        <Stat label="Unpaid" value={fmtMoney(unpaid)} tone="warn" />
      </div>

      <div className={s.grid}>
        <Card title="Live map" extra={<button type="button" className={s.link} onClick={() => go('map')}>Open full map</button>}>
          <FleetMap cars={state.cars} statusOf={statusOf} onSelect={() => go('map')} />
        </Card>
        <Card title="Alerts" extra={<button type="button" className={s.link} onClick={() => go('alerts')}>See all</button>}>
          {alerts.length === 0 ? <Empty>No new alerts</Empty> : (
            <ul className={s.alerts}>
              {alerts.map((a) => (
                <li key={a.id}><i className={`${s.dot} ${s[a.level]}`} /><span>{a.text}</span><time>{fmtDate(a.time).split(', ')[1]}</time></li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Returns today" extra={`${returns.length} cars`}>
        {returns.length === 0 ? <Empty>No returns today</Empty> : (
          <div className={t.wrap}>
            <table className={`${t.table} ${t.stack}`}>
              <thead><tr><th>Contract</th><th>Car</th><th>Renter</th><th>Return time</th><th>Status</th></tr></thead>
              <tbody>
                {returns.map((k) => (
                  <tr key={k.id} className={t.click} onClick={() => { window.location.hash = `/contracts?open=${k.id}`; }}>
                    <td data-label="Contract"><b>{k.id}</b></td>
                    <td data-label="Car">{carName(k.carId)}</td>
                    <td data-label="Renter">{renter(k.renterId)?.name}</td>
                    <td data-label="Return time">{fmtDate(k.end)}</td>
                    <td data-label="Status"><Pill status={isOverdue(k) ? 'overdue' : 'ontime'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
