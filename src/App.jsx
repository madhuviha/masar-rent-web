import { useEffect, useState } from 'react';
import { StoreProvider, useSession, useStore } from './lib/store.jsx';
import { pagesFor } from './lib/roles.js';
import Login, { SetPassword } from './pages/Login.jsx';
import Permissions from './pages/Permissions.jsx';
import Audit from './pages/Audit.jsx';
import Account from './pages/Account.jsx';
import Toast from './components/Toast.jsx';
import Users from './pages/Users.jsx';
import Companies from './pages/Companies.jsx';
import Shell, { NAV } from './components/Shell.jsx';
import Dashboard from './pages/Dashboard.jsx';
import LiveMap from './pages/LiveMap.jsx';
import Cars from './pages/Cars.jsx';
import Contracts from './pages/Contracts.jsx';
import Renters from './pages/Renters.jsx';
import Invoices from './pages/Invoices.jsx';
import Maintenance from './pages/Maintenance.jsx';
import Alerts from './pages/Alerts.jsx';
import Reports from './pages/Reports.jsx';

const PAGES = { dashboard: Dashboard, map: LiveMap, cars: Cars, contracts: Contracts, renters: Renters, invoices: Invoices, maintenance: Maintenance, alerts: Alerts, reports: Reports, users: Users, companies: Companies, permissions: Permissions, audit: Audit, account: Account, allusers: (p) => <Users all {...p} /> };
const KEYS = NAV.map(([k]) => k);

// Simple hash routing: #/cars, #/contracts ... works on any static host.
const readHash = () => {
  const key = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return KEYS.includes(key) || key === 'set-password' ? key : 'dashboard';
};

export default function App() {
  return <StoreProvider><Portal /><Toast /></StoreProvider>;
}

function Portal() {
  const { me } = useStore();
  const { user, permissions } = useSession();
  const [page, setPage] = useState(readHash);
  useEffect(() => {
    const onHash = () => setPage(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  // If this role can't open the page, show its first allowed page
  const allowed = pagesFor(user, permissions);
  const current = allowed.includes(page) ? page : allowed[0];
  useEffect(() => {
    const label = NAV.find(([k]) => k === current)?.[1] || 'Sign in';
    document.title = `${label} · Masar Rent`;
    window.scrollTo(0, 0);
    document.getElementById('page-scroll')?.scrollTo(0, 0);
  }, [current]);

  if (page === 'set-password') return <SetPassword />;
  if (me === undefined) return <div className="boot">Loading…</div>;
  if (!user) return <Login />;
  const go = (key) => { window.location.hash = `/${key}`; };
  const Page = PAGES[current];
  return (
    <Shell page={current} go={go}>
      <Page go={go} />
    </Shell>
  );
}
