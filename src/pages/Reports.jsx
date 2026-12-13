import { Download } from 'lucide-react';
import { useStore, useLookups } from '../lib/store.jsx';
import { fmtMoney, invoiceTotal, rentalDays } from '../lib/money.js';
import { PageHead, Card, Stat, Button } from '../components/ui.jsx';
import s from './Reports.module.css';

export default function Reports() {
  const { state } = useStore();
  const { statusOf } = useLookups();

  const revenue = state.invoices.reduce((x, i) => x + invoiceTotal(i), 0);
  const openValue = state.contracts.filter((c) => c.status === 'open').reduce((x, c) => x + rentalDays(c.start, c.end) * c.dailyRate, 0);
  const busy = state.cars.filter((c) => ['rented', 'overdue'].includes(statusOf(c))).length;
  const utilisation = Math.round((busy / state.cars.length) * 100);

  // Rent earned per car (open contracts estimated + closed invoices)
  const perCar = state.cars.map((car) => {
    const value = state.contracts.filter((c) => c.carId === car.id).reduce((x, c) => {
      const inv = state.invoices.find((i) => i.id === c.invoiceId);
      return x + (inv ? invoiceTotal(inv) : rentalDays(c.start, c.end) * c.dailyRate);
    }, 0);
    return { label: `${car.plate} ${car.model}`, value };
  }).sort((a, b) => b.value - a.value);
  const max = Math.max(1, ...perCar.map((p) => p.value));

  const byStatus = ['rented', 'overdue', 'available', 'maintenance'].map((st) => ({ st, n: state.cars.filter((c) => statusOf(c) === st).length }));

  const exportCsv = () => {
    const rows = [['Car', 'Revenue QAR'], ...perCar.map((p) => [p.label, p.value])];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'masar-rent-revenue.csv' });
    a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <PageHead title="Reports" subtitle="Revenue and fleet use">
        <Button icon={Download} onClick={exportCsv}>Export CSV</Button>
      </PageHead>
      <div className={s.stats}>
        <Stat label="Invoiced" value={fmtMoney(revenue)} tone="ok" />
        <Stat label="Open contracts value" value={fmtMoney(openValue)} />
        <Stat label="Fleet in use" value={`${utilisation}%`} />
        <Stat label="Contracts" value={state.contracts.length} />
      </div>
      <div className={s.grid}>
        <Card title="Revenue per car">
          <ul className={s.bars}>
            {perCar.map((p) => (
              <li key={p.label}>
                <span className={s.label}>{p.label}</span>
                <span className={s.track}><i style={{ width: `${(p.value / max) * 100}%` }} /></span>
                <b>{fmtMoney(p.value)}</b>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Fleet status">
          <div className={s.stack} role="img" aria-label={byStatus.map((b) => `${b.st} ${b.n}`).join(', ')}>
            {byStatus.filter((b) => b.n).map((b) => <i key={b.st} className={s[b.st]} style={{ flex: b.n }} />)}
          </div>
          <ul className={s.legend}>
            {byStatus.map((b) => <li key={b.st}><i className={s[b.st]} />{b.st[0].toUpperCase() + b.st.slice(1)}<b>{b.n}</b></li>)}
          </ul>
        </Card>
      </div>
    </>
  );
}
