import { useState } from 'react';
import { LayoutDashboard, MapPin, Car, FileText, Users, Receipt, Wrench, Bell, BarChart3, Menu, X } from 'lucide-react';
import { useStore } from '../lib/store.jsx';
import s from './Shell.module.css';

export const NAV = [
  ['dashboard', 'Dashboard', LayoutDashboard],
  ['map', 'Live map', MapPin],
  ['cars', 'Cars', Car],
  ['contracts', 'Contracts', FileText],
  ['renters', 'Renters', Users],
  ['invoices', 'Invoices', Receipt],
  ['maintenance', 'Maintenance', Wrench],
  ['alerts', 'Alerts', Bell],
  ['reports', 'Reports', BarChart3],
];

export default function Shell({ page, go, children }) {
  const [open, setOpen] = useState(false);
  const { state } = useStore();
  const unread = state.alerts.filter((a) => !a.read).length;
  const navigate = (key) => { go(key); setOpen(false); };

  return (
    <div className={s.shell}>
      <aside className={`${s.sidebar} ${open ? s.open : ''}`}>
        <div className={s.brand}>MASAR <span>RENT</span></div>
        <nav aria-label="Main">
          {NAV.map(([key, label, Icon]) => (
            <button key={key} type="button" className={page === key ? s.active : ''} aria-current={page === key ? 'page' : undefined} onClick={() => navigate(key)}>
              <Icon size={18} aria-hidden="true" /><span>{label}</span>
              {key === 'alerts' && unread > 0 && <em className={s.badge}>{unread}</em>}
            </button>
          ))}
        </nav>
        <div className={s.company}>{state.company.name}<br /><small>{state.company.city}</small></div>
      </aside>
      {open && <div className={s.shade} onClick={() => setOpen(false)} />}
      <div className={s.main}>
        <button type="button" className={s.menuBtn} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}<span>Menu</span>
        </button>
        {children}
      </div>
    </div>
  );
}
