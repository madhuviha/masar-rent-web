import { useEffect, useState } from 'react';
import { LayoutDashboard, MapPin, Car, FileText, Users, Receipt, Wrench, Bell, BarChart3, Menu, X, PanelLeftClose, PanelLeftOpen, UserCog, Building2, LogOut, ShieldCheck, KeyRound, ScrollText, CircleUser } from 'lucide-react';
import { useStore, useSession } from '../lib/store.jsx';
import { ROLES, pagesFor } from '../lib/roles.js';
import s from './Shell.module.css';

const GROUPS = [
  ['Overview', [['dashboard', 'Dashboard', LayoutDashboard], ['map', 'Live map', MapPin], ['alerts', 'Alerts', Bell]]],
  ['Rentals', [['cars', 'Cars', Car], ['contracts', 'Contracts', FileText], ['renters', 'Renters', Users]]],
  ['Business', [['invoices', 'Invoices', Receipt], ['maintenance', 'Maintenance', Wrench], ['reports', 'Reports', BarChart3]]],
  ['Super admin', [['companies', 'Companies', Building2], ['allusers', 'All users', ShieldCheck]]],
  ['Settings', [['users', 'Users', UserCog], ['permissions', 'Permissions', KeyRound], ['audit', 'Audit log', ScrollText], ['account', 'My account', CircleUser]]],
];
export const NAV = GROUPS.flatMap(([, items]) => items);

const readSmall = () => { try { return localStorage.getItem('masar-rent-sidebar') === 'small'; } catch { return false; } };

export default function Shell({ page, go, children }) {
  const [open, setOpen] = useState(false);
  const [small, setSmall] = useState(readSmall);
  const { state, signOut } = useStore();
  const { user, company, permissions } = useSession();
  const allowed = pagesFor(user, permissions);
  const groups = GROUPS.map(([title, items]) => [title, items.filter(([k]) => allowed.includes(k))]).filter(([, items]) => items.length);
  const unread = state.alerts.filter((a) => !a.read).length;
  const navigate = (key) => { go(key); setOpen(false); };
  useEffect(() => { try { localStorage.setItem('masar-rent-sidebar', small ? 'small' : 'big'); } catch { /* ignore */ } }, [small]);
  const initials = user.name.split(' ').map((w) => w[0]).slice(0, 2).join('');

  return (
    <div className={s.shell}>
      <aside className={`${s.sidebar} ${open ? s.open : ''} ${small ? s.small : ''}`}>
        <div className={s.brand}>
          <span className={`${s.logo} ${user.role === 'superadmin' ? s.admin : ''}`}>M</span>
          <span className={s.brandText}>MASAR <b>{user.role === 'superadmin' ? 'ADMIN' : 'RENT'}</b></span>
        </div>

        <nav aria-label="Main" className={s.nav}>
          {groups.map(([title, items]) => (
            <div key={title} className={s.group}>
              <p className={s.groupTitle}>{title}</p>
              {items.map(([key, label, Icon]) => (
                <button key={key} type="button" title={small ? label : undefined}
                  className={`${s.item} ${page === key ? s.active : ''}`}
                  aria-current={page === key ? 'page' : undefined} onClick={() => navigate(key)}>
                  <Icon size={19} aria-hidden="true" />
                  <span className={s.label}>{label}</span>
                  {key === 'alerts' && unread > 0 && <em className={s.badge}>{unread}</em>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className={s.foot}>
          <div className={s.user}>
            <span className={s.avatar}>{initials}</span>
            <span className={s.label}><b>{user.name}</b><small>{ROLES[user.role].label}{company ? ` · ${company.name}` : ' · Al Masar'}</small></span>
          </div>
          <button type="button" className={s.collapse} onClick={signOut} title={small ? 'Sign out' : undefined}>
            <LogOut size={18} /><span className={s.label}>Sign out</span>
          </button>
          <button type="button" className={s.collapse} onClick={() => setSmall(!small)} aria-label={small ? 'Expand sidebar' : 'Shrink sidebar'}>
            {small ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}<span className={s.label}>Shrink menu</span>
          </button>
        </div>
      </aside>
      {open && <div className={s.shade} onClick={() => setOpen(false)} />}
      <div className={s.main} id="page-scroll">
        <button type="button" className={s.menuBtn} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}<span>Menu</span>
        </button>
        {children}
      </div>
    </div>
  );
}
