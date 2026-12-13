import { useState } from 'react';
import { CheckCheck, AlertTriangle, Info, OctagonAlert } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import { fmtDate } from '../lib/money.js';
import { PageHead, Card, Button, Empty } from '../components/ui.jsx';
import t from '../components/table.module.css';
import s from './Alerts.module.css';

const ICON = { danger: OctagonAlert, warning: AlertTriangle, info: Info };

export default function Alerts({ go }) {
  const { state, dispatch } = useStore();
  const [filter, setFilter] = useState('unread');
  const list = state.alerts.filter((a) => filter === 'all' || (filter === 'unread' ? !a.read : a.level === filter));
  const unread = state.alerts.filter((a) => !a.read).length;

  return (
    <>
      <PageHead title="Alerts" subtitle="Late returns, speeding, border and service alerts">
        <Button icon={CheckCheck} disabled={!unread} onClick={() => dispatch({ type: 'alert/read', id: 'all' })}>Mark all as read</Button>
      </PageHead>
      <Card>
        <div className={`${t.chips} ${s.chips}`}>
          {[['unread', `Unread (${unread})`], ['all', 'All'], ['danger', 'Urgent'], ['warning', 'Warning'], ['info', 'Info']].map(([k, label]) => (
            <button key={k} type="button" className={`${t.chip} ${filter === k ? t.on : ''}`} onClick={() => setFilter(k)}>{label}</button>
          ))}
        </div>
        {list.length === 0 ? <Empty>No alerts here</Empty> : (
          <ul className={s.list}>
            {list.map((a) => {
              const Icon = ICON[a.level];
              return (
                <li key={a.id} className={`${s.item} ${s[a.level]} ${a.read ? s.read : ''}`}>
                  <Icon size={20} aria-hidden="true" />
                  <div className={s.body}><b>{a.text}</b><span>{fmtDate(a.time)}</span></div>
                  <div className={s.actions}>
                    <Button className={s.small} onClick={() => go('map')}>Map</Button>
                    {!a.read && <Button className={s.small} onClick={() => dispatch({ type: 'alert/read', id: a.id })}>Mark read</Button>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
