import { useCallback, useEffect, useState } from 'react';
import { Search, Download, ShieldAlert } from 'lucide-react';
import { api, useStore, useSession } from '../lib/store.jsx';
import { PageHead, Card, Button, Empty } from '../components/ui.jsx';
import t from '../components/table.module.css';
import s from './Audit.module.css';

const TYPES = [['', 'All'], ['auth', 'Sign-in & passwords'], ['user', 'Users'], ['permissions', 'Permissions'], ['company', 'Companies'], ['car', 'Cars'], ['contract', 'Contracts'], ['renter', 'Renters'], ['invoice', 'Invoices'], ['maintenance', 'Maintenance']];
const when = (iso) => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });

export default function Audit() {
  const { notify } = useStore();
  const { user } = useSession();
  const sup = user.role === 'superadmin';
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(false);

  const load = useCallback(async (before) => {
    const p = new URLSearchParams({ ...(q && { q }), ...(type && { type }), ...(failed && { failed: '1' }), ...(before && { before }) });
    try {
      const r = await api(`/audit?${p}`);
      setRows((old) => (before ? [...(old || []), ...r] : r));
      setMore(r.length === 100);
    } catch (e) { notify(e.message, 'bad'); }
  }, [q, type, failed, notify]);
  useEffect(() => { const h = setTimeout(() => load(), 250); return () => clearTimeout(h); }, [load]);

  const csv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [['Time', 'Company', 'User', 'Action', 'Details', 'Result', 'IP'], ...(rows || []).map((r) => [r.at, r.companyName || '', r.user || '', r.action, r.summary, r.ok ? 'OK' : 'Failed', r.ip || ''])];
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([lines.map((l) => l.map(esc).join(',')).join('\n')], { type: 'text/csv' })), download: 'masar-rent-audit-log.csv' });
    a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <PageHead title="Audit log" subtitle={sup ? 'Everything that happened on the platform' : 'Every sign-in and change in your company'}>
        <Button icon={Download} onClick={csv} disabled={!rows?.length}>Export CSV</Button>
      </PageHead>
      <Card>
        <div className={t.toolbar}>
          <label className={t.search}><Search size={16} aria-hidden="true" /><input placeholder="Search user, action or details" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search audit log" /></label>
          <select className={s.select} value={type} onChange={(e) => setType(e.target.value)} aria-label="Type">{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <button type="button" className={`${t.chip} ${failed ? t.on : ''}`} onClick={() => setFailed(!failed)}><ShieldAlert size={14} /> Failed only</button>
        </div>
        {rows === null ? <Empty>Loading…</Empty> : rows.length === 0 ? <Empty>Nothing found</Empty> : (
          <>
            <ul className={s.list}>
              {rows.map((r) => (
                <li key={r.id} className={r.ok ? '' : s.bad}>
                  <span className={s.dot} aria-hidden="true" />
                  <div className={s.body}>
                    <p className={s.summary}>{r.summary}</p>
                    <p className={s.meta}>
                      <code>{r.action}</code>
                      <span>{r.user || 'Unknown user'}</span>
                      {sup && r.companyName && <span>{r.companyName}</span>}
                      {r.ip && <span>IP {r.ip}</span>}
                      {!r.ok && <b>Failed</b>}
                    </p>
                  </div>
                  <time className={s.time}>{when(r.at)}</time>
                </li>
              ))}
            </ul>
            {more && <div className={s.more}><Button onClick={() => load(rows[rows.length - 1].id)}>Load older</Button></div>}
          </>
        )}
      </Card>
    </>
  );
}
