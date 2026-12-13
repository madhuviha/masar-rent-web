import { useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import {
  LayoutDashboard, MapPin, Car, FileText, Users, Receipt, Wrench, Bell, BarChart3,
  Plus, Menu, X, Gauge, Fuel,
} from 'lucide-react';
import { cars, contracts, alerts, returnsToday } from './data.js';

const STATUS = {
  rented: { label: 'Rented', color: '#1F1B4D' },
  available: { label: 'Available', color: '#0B6B3C' },
  overdue: { label: 'Overdue', color: '#A32D2D' },
  maintenance: { label: 'Maintenance', color: '#8A6500' },
};

const CONTRACT_STATE = {
  ontime: { label: 'On time', cls: 'pill ok' },
  overdue: { label: 'Overdue', cls: 'pill bad' },
  extrakm: { label: 'Extra km', cls: 'pill warn' },
};

const NAV = [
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

function carIcon(car) {
  const { color } = STATUS[car.status];
  return L.divIcon({
    className: 'car-marker',
    html: `<span style="background:${color}">${car.plate}</span>`,
    iconSize: null,
  });
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const carById = useMemo(() => Object.fromEntries(cars.map((c) => [c.id, c])), []);
  const count = (s) => cars.filter((c) => c.status === s).length;
  const shown = filter === 'all' ? cars : cars.filter((c) => c.status === filter);

  return (
    <div className="shell">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">MASAR <span>RENT</span></div>
        <nav aria-label="Main">
          {NAV.map(([key, label, Icon]) => (
            <button key={key} type="button" className={key === 'dashboard' ? 'active' : ''} onClick={() => setMenuOpen(false)}>
              <Icon size={18} aria-hidden="true" /> {label}
            </button>
          ))}
        </nav>
      </aside>
      {menuOpen && <div className="shade" onClick={() => setMenuOpen(false)} />}

      <main>
        <header className="top">
          <button type="button" className="menu-btn" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div>
            <h1>Dashboard</h1>
            <p>Al Masar Rent a Car · Doha</p>
          </div>
          <button type="button" className="primary"><Plus size={16} aria-hidden="true" /> New contract</button>
        </header>

        <section className="stats" aria-label="Fleet summary">
          <Stat label="Rented now" value={count('rented') + count('overdue')} />
          <Stat label="Available" value={count('available')} tone="ok" />
          <Stat label="Returns today" value={returnsToday} />
          <Stat label="Overdue" value={count('overdue')} tone="bad" />
        </section>

        <section className="grid">
          <div className="card map-card">
            <div className="card-head">
              <h2>Live map</h2>
              <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Show cars">
                <option value="all">All cars ({cars.length})</option>
                {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label} ({count(k)})</option>)}
              </select>
            </div>
            <MapContainer center={[25.25, 51.5]} zoom={10} scrollWheelZoom className="map">
              <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {shown.map((car) => (
                <Marker key={car.id} position={[car.lat, car.lng]} icon={carIcon(car)}>
                  <Popup>
                    <b>{car.name} {car.plate}</b><br />
                    {STATUS[car.status].label}<br />
                    <Gauge size={12} /> {car.speed} km/h · <Fuel size={12} /> {car.fuel}%<br />
                    Odometer {car.odometer.toLocaleString()} km
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>

          <div className="card">
            <div className="card-head"><h2>Alerts</h2><span className="muted">{alerts.length} new</span></div>
            <ul className="alerts">
              {alerts.map((a) => <li key={a.id}><span className={`dot ${a.level}`} />{a.text}</li>)}
            </ul>
          </div>
        </section>

        <section className="card">
          <div className="card-head"><h2>Active contracts</h2><span className="muted">{contracts.length} open</span></div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Contract</th><th>Car</th><th>Renter</th><th>Return</th><th>Km used</th><th>Status</th></tr></thead>
              <tbody>
                {contracts.map((c) => {
                  const car = carById[c.carId];
                  const st = CONTRACT_STATE[c.state];
                  return (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td>{car.name} {car.plate}</td>
                      <td>{c.renter}</td>
                      <td>{c.returnAt}</td>
                      <td>{c.kmUsed} / {c.kmIncluded}</td>
                      <td><span className={st.cls}>{st.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        <p className="note">Sample data. The next step connects this page to real trackers.</p>
      </main>
    </div>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <b className={tone || ''}>{value}</b>
    </div>
  );
}
