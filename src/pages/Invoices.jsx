import { useState } from 'react';
import { Printer, Check } from 'lucide-react';
import { useStore, useLookups, useCan } from '../lib/store.jsx';
import { fmtDay, fmtMoney, invoiceTotal } from '../lib/money.js';
import { PageHead, Card, Stat, Pill, Button, Modal, Empty } from '../components/ui.jsx';
import t from '../components/table.module.css';
import s from './Invoices.module.css';

export default function Invoices() {
  const { state, dispatch } = useStore();
  const { carName, renter } = useLookups();
  const [openId, setOpenId] = useState(null);
  const can = useCan();
  const contract = (id) => state.contracts.find((c) => c.id === id);
  const paid = state.invoices.filter((i) => i.paid).reduce((x, i) => x + invoiceTotal(i), 0);
  const unpaid = state.invoices.filter((i) => !i.paid).reduce((x, i) => x + invoiceTotal(i), 0);
  const inv = state.invoices.find((i) => i.id === openId);
  const k = inv && contract(inv.contractId);

  return (
    <>
      <PageHead title="Invoices" subtitle="Made automatically when a car is checked in" />
      <div className={s.stats}>
        <Stat label="Invoices" value={state.invoices.length} />
        <Stat label="Paid" value={fmtMoney(paid)} tone="ok" />
        <Stat label="Unpaid" value={fmtMoney(unpaid)} tone="bad" />
      </div>
      <Card>
        {state.invoices.length === 0 ? <Empty>No invoices yet. Check in a car to make one.</Empty> : (
          <div className={t.wrap}>
            <table className={`${t.table} ${t.stack}`}>
              <thead><tr><th>Invoice</th><th>Date</th><th>Renter</th><th>Car</th><th className={t.num}>Total</th><th>Status</th></tr></thead>
              <tbody>
                {state.invoices.map((i) => {
                  const c = contract(i.contractId);
                  return (
                    <tr key={i.id} className={t.click} onClick={() => setOpenId(i.id)}>
                      <td data-label="Invoice"><b>{i.id}</b><span className={t.sub}>{i.contractId}</span></td>
                      <td data-label="Date">{fmtDay(i.date)}</td>
                      <td data-label="Renter">{renter(c?.renterId)?.name}</td>
                      <td data-label="Car">{carName(c?.carId)}</td>
                      <td data-label="Total" className={t.num}><b>{fmtMoney(invoiceTotal(i))}</b></td>
                      <td data-label="Status"><Pill status={i.paid ? 'paid' : 'unpaid'} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {inv && (
        <Modal title={`Invoice ${inv.id}`} onClose={() => setOpenId(null)}
          footer={<>
            <Button icon={Printer} onClick={() => window.print()}>Print</Button>
            {!inv.paid && can('invoice.pay') && <Button variant="primary" icon={Check} onClick={() => dispatch({ type: 'invoice/paid', id: inv.id })}>Mark as paid</Button>}
          </>}>
          <div className={s.paper} id="invoice-print">
            <div className={s.head}>
              <div><b>{state.company.name}</b><span>{state.company.city}, Qatar</span></div>
              <div className={s.right}><b>{inv.id}</b><span>{fmtDay(inv.date)}</span><Pill status={inv.paid ? 'paid' : 'unpaid'} /></div>
            </div>
            <p className={s.to}>Bill to <b>{renter(k?.renterId)?.name}</b> · {renter(k?.renterId)?.phone}<br />{carName(k?.carId)} · contract {k?.id}</p>
            <table className={s.lines}>
              <tbody>
                {inv.lines.map(([label, v]) => <tr key={label}><td>{label}</td><td>{fmtMoney(v)}</td></tr>)}
                <tr className={s.total}><td>Total</td><td>{fmtMoney(invoiceTotal(inv))}</td></tr>
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </>
  );
}
