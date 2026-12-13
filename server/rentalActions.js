// Every change to a company's rental data goes through here, on the server.
// Each action says which module it needs "edit" rights on, checks its input,
// and returns the new data plus a short line for the audit log.
import { calcCharges } from '../src/lib/money.js';

class InputError extends Error { constructor(m) { super(m); this.status = 400; } }
const fail = (m) => { throw new InputError(m); };
const num = (v, name, { min = 0, max = 1e9 } = {}) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) fail(`${name} is not valid`);
  return n;
};
const text = (v, name, { min = 1, max = 120, optional = false } = {}) => {
  const s = String(v ?? '').trim();
  if (optional && !s) return '';
  if (s.length < min || s.length > max) fail(`${name} is not valid`);
  return s;
};
const date = (v, name) => { const d = new Date(v); if (Number.isNaN(d.getTime())) fail(`${name} is not valid`); return d.toISOString(); };
const find = (list, id, name) => list.find((x) => x.id === id) || fail(`${name} not found`);
const nextId = (list) => Math.max(0, ...list.map((x) => x.id)) + 1;
const carLabel = (c) => `${c.make} ${c.model} ${c.plate}`;

export const ACTIONS = {
  'car/add': {
    module: 'cars',
    apply(s, p) {
      const car = {
        make: text(p.make, 'Make', { max: 40 }), model: text(p.model, 'Model', { max: 40 }),
        plate: text(p.plate, 'Plate', { max: 6 }), year: num(p.year, 'Year', { min: 1990, max: 2100 }),
        category: text(p.category, 'Category', { max: 20 }), dailyRate: num(p.dailyRate, 'Daily rate', { min: 1 }),
        kmPerDay: num(p.kmPerDay, 'Km per day'), fuel: num(p.fuel, 'Fuel', { max: 100 }), odometer: num(p.odometer, 'Odometer'),
        nextServiceKm: num(p.nextServiceKm, 'Next service'), insuranceUntil: date(p.insuranceUntil, 'Insurance date'),
        istimaraUntil: date(p.istimaraUntil, 'Istimara date'), imei: text(p.imei, 'IMEI', { optional: true, max: 15 }),
      };
      if (!/^\d{1,6}$/.test(car.plate)) fail('Plate is 1 to 6 digits');
      if (s.cars.some((c) => c.plate === car.plate)) fail('This plate already exists');
      if (s.carLimit && s.cars.length >= s.carLimit) fail(`Your plan allows ${s.carLimit} cars. Ask Al Masar to upgrade.`);
      const id = nextId(s.cars);
      return { data: { ...s, cars: [...s.cars, { id, status: 'available', speed: 0, lat: 25.2854, lng: 51.531, ...car }] }, summary: `Added car ${carLabel(car)}`, target: `car:${id}` };
    },
  },
  'car/immobilize': {
    module: 'map',
    apply(s, p, id) {
      const car = find(s.cars, id, 'Car');
      if (!car.blocked && car.speed > 0) fail('The car is moving. Engine block works only when it has stopped.');
      return { data: { ...s, cars: s.cars.map((c) => (c.id === id ? { ...c, blocked: !c.blocked } : c)) }, summary: `${car.blocked ? 'Allowed' : 'Blocked'} engine start: ${carLabel(car)}`, target: `car:${id}` };
    },
  },
  'contract/create': {
    module: 'contracts',
    apply(s, p) {
      const car = find(s.cars, Number(p.carId), 'Car');
      const renter = find(s.renters, Number(p.renterId), 'Renter');
      if (car.status !== 'available') fail('This car is not available');
      if (renter.blocked) fail('This renter is blocked');
      const start = date(p.start, 'Pick-up'); const end = date(p.end, 'Return');
      if (end <= start) fail('Return must be after pick-up');
      if (new Date(renter.licenseUntil) < new Date(end)) fail('Driving license expires before the return date');
      const id = `C-${s.nextNumbers.contract}`;
      const contract = { id, carId: car.id, renterId: renter.id, start, end, deposit: num(p.deposit, 'Deposit'), dailyRate: car.dailyRate, kmPerDay: car.kmPerDay, odoOut: car.odometer, fuelOut: car.fuel, status: 'open' };
      return {
        data: { ...s, contracts: [contract, ...s.contracts], cars: s.cars.map((c) => (c.id === car.id ? { ...c, status: 'rented' } : c)), nextNumbers: { ...s.nextNumbers, contract: s.nextNumbers.contract + 1 } },
        summary: `Created contract ${id}: ${carLabel(car)} for ${renter.name}`, target: `contract:${id}`,
      };
    },
  },
  'contract/checkin': {
    module: 'contracts',
    apply(s, p) {
      const k = s.contracts.find((c) => c.id === p.contractId) || fail('Contract not found');
      if (k.status !== 'open') fail('This contract is already closed');
      const odoIn = num(p.odoIn, 'Odometer'); const fuelIn = num(p.fuelIn, 'Fuel', { max: 100 });
      if (odoIn < k.odoOut) fail(`Odometer must be at least ${k.odoOut}`);
      const returnedAt = date(p.returnedAt, 'Return time');
      const lines = calcCharges(k, { odoIn, fuelIn, returnedAt }, s.rates).lines;
      const dmg = num(p.damage?.amount || 0, 'Damage');
      if (dmg > 0) lines.push([`Damage: ${text(p.damage?.note, 'Note', { optional: true, max: 120 }) || 'see photos'}`, dmg]);
      const invoiceId = `INV-${s.nextNumbers.invoice}`;
      const total = lines.reduce((x, [, v]) => x + v, 0);
      return {
        data: {
          ...s,
          contracts: s.contracts.map((c) => (c.id === k.id ? { ...c, status: 'closed', odoIn, fuelIn, returnedAt, invoiceId } : c)),
          cars: s.cars.map((c) => (c.id === k.carId ? { ...c, status: 'available', odometer: odoIn, fuel: fuelIn, speed: 0 } : c)),
          invoices: [{ id: invoiceId, contractId: k.id, date: returnedAt, lines, paid: false }, ...s.invoices],
          nextNumbers: { ...s.nextNumbers, invoice: s.nextNumbers.invoice + 1 },
        },
        summary: `Checked in ${k.id}, invoice ${invoiceId} QAR ${total}`, target: `contract:${k.id}`,
      };
    },
  },
  'invoice/paid': {
    module: 'invoices',
    apply(s, p, id) {
      const inv = s.invoices.find((i) => i.id === id) || fail('Invoice not found');
      if (inv.paid) fail('Already paid');
      return { data: { ...s, invoices: s.invoices.map((i) => (i.id === id ? { ...i, paid: true, paidAt: new Date().toISOString() } : i)) }, summary: `Marked invoice ${id} as paid`, target: `invoice:${id}` };
    },
  },
  'renter/add': {
    module: 'renters',
    apply(s, p) {
      const r = { name: text(p.name, 'Name', { min: 3, max: 80 }), phone: text(p.phone, 'Phone', { max: 20 }), idNumber: text(p.idNumber, 'QID', { max: 11 }), nationality: text(p.nationality, 'Nationality', { optional: true, max: 40 }), licenseUntil: date(p.licenseUntil, 'License date') };
      if (!/^\d{11}$/.test(r.idNumber)) fail('Qatar ID has 11 digits');
      if (s.renters.some((x) => x.idNumber === r.idNumber)) fail('A renter with this QID already exists');
      const id = nextId(s.renters);
      return { data: { ...s, renters: [...s.renters, { id, blocked: false, ...r }] }, summary: `Added renter ${r.name}`, target: `renter:${id}` };
    },
  },
  'renter/block': {
    module: 'renters',
    apply(s, p, id) {
      const r = find(s.renters, id, 'Renter');
      return { data: { ...s, renters: s.renters.map((x) => (x.id === id ? { ...x, blocked: !x.blocked } : x)) }, summary: `${r.blocked ? 'Unblocked' : 'Blocked'} renter ${r.name}`, target: `renter:${id}` };
    },
  },
  'maintenance/done': {
    module: 'maintenance',
    apply(s, p, id) {
      const job = find(s.maintenance, id, 'Job');
      return {
        data: {
          ...s,
          maintenance: s.maintenance.map((m) => (m.id === id ? { ...m, status: 'done' } : m)),
          cars: s.cars.map((c) => (c.id === job.carId && c.status === 'maintenance' ? { ...c, status: 'available' } : c)),
        },
        summary: `Finished job "${job.type}"`, target: `maintenance:${id}`,
      };
    },
  },
  'alert/read': {
    module: 'alerts', level: 'view', quiet: true,
    apply(s, p, id) {
      return { data: { ...s, alerts: s.alerts.map((a) => (id === 'all' || a.id === id ? { ...a, read: true } : a)) }, summary: id === 'all' ? 'Marked all alerts as read' : `Marked alert ${id} as read`, target: 'alerts' };
    },
  },
};

export const emptyCompanyData = () => ({
  rates: { extraKm: 0.5, lateHour: 25, fuelPer10: 15 },
  cars: [], renters: [], contracts: [], invoices: [], maintenance: [], alerts: [],
  nextNumbers: { contract: 1001, invoice: 2001 },
});
