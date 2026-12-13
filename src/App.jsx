import { useEffect, useState } from 'react';
import { StoreProvider } from './lib/store.jsx';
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

const PAGES = { dashboard: Dashboard, map: LiveMap, cars: Cars, contracts: Contracts, renters: Renters, invoices: Invoices, maintenance: Maintenance, alerts: Alerts, reports: Reports };
const KEYS = NAV.map(([k]) => k);

// Simple hash routing: #/cars, #/contracts ... works on any static host.
const readHash = () => {
  const key = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return KEYS.includes(key) ? key : 'dashboard';
};

export default function App() {
  const [page, setPage] = useState(readHash);
  useEffect(() => {
    const onHash = () => setPage(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    const label = NAV.find(([k]) => k === page)?.[1];
    document.title = `${label} · Masar Rent`;
    window.scrollTo(0, 0);
  }, [page]);

  const go = (key) => { window.location.hash = `/${key}`; };
  const Page = PAGES[page];
  return (
    <StoreProvider>
      <Shell page={page} go={go}>
        <Page go={go} />
      </Shell>
    </StoreProvider>
  );
}
