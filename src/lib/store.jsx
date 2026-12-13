import { createContext, useContext, useEffect, useReducer } from 'react';
import { sampleState } from './sampleData.js';
import { calcCharges } from './money.js';
import { canDo } from './roles.js';

const KEY = 'masar-rent-demo-v2';
const StoreContext = createContext(null);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Array.isArray(saved.cars)) return saved;
  } catch { /* ignore broken storage */ }
  return sampleState;
}

function reducer(state, action) {
  switch (action.type) {
    case 'contract/create': {
      const { carId, renterId, start, end, deposit } = action.payload;
      const car = state.cars.find((c) => c.id === carId);
      const id = `C-${state.nextNumbers.contract}`;
      const contract = {
        id, carId, renterId, start, end, deposit,
        dailyRate: car.dailyRate, kmPerDay: car.kmPerDay,
        odoOut: car.odometer, fuelOut: car.fuel, status: 'open',
      };
      return {
        ...state,
        contracts: [contract, ...state.contracts],
        cars: state.cars.map((c) => (c.id === carId ? { ...c, status: 'rented' } : c)),
        nextNumbers: { ...state.nextNumbers, contract: state.nextNumbers.contract + 1 },
      };
    }
    case 'contract/checkin': {
      const { contractId, odoIn, fuelIn, returnedAt, damage } = action.payload;
      const contract = state.contracts.find((c) => c.id === contractId);
      const lines = calcCharges(contract, { odoIn, fuelIn, returnedAt }, state.rates).lines;
      if (damage?.amount > 0) lines.push([`Damage: ${damage.note || 'see photos'}`, Number(damage.amount)]);
      const invoiceId = `INV-${state.nextNumbers.invoice}`;
      return {
        ...state,
        contracts: state.contracts.map((c) => (c.id === contractId
          ? { ...c, status: 'closed', odoIn, fuelIn, returnedAt, invoiceId } : c)),
        cars: state.cars.map((c) => (c.id === contract.carId
          ? { ...c, status: 'available', odometer: odoIn, fuel: fuelIn, speed: 0 } : c)),
        invoices: [{ id: invoiceId, contractId, date: returnedAt, lines, paid: false }, ...state.invoices],
        nextNumbers: { ...state.nextNumbers, invoice: state.nextNumbers.invoice + 1 },
      };
    }
    case 'invoice/paid':
      return { ...state, invoices: state.invoices.map((i) => (i.id === action.id ? { ...i, paid: true } : i)) };
    case 'alert/read':
      return { ...state, alerts: state.alerts.map((a) => (action.id === 'all' || a.id === action.id ? { ...a, read: true } : a)) };
    case 'renter/add': {
      const id = Math.max(0, ...state.renters.map((r) => r.id)) + 1;
      return { ...state, renters: [...state.renters, { id, blocked: false, ...action.payload }] };
    }
    case 'renter/block':
      return { ...state, renters: state.renters.map((r) => (r.id === action.id ? { ...r, blocked: !r.blocked } : r)) };
    case 'maintenance/done':
      return {
        ...state,
        maintenance: state.maintenance.map((m) => (m.id === action.id ? { ...m, status: 'done' } : m)),
        cars: state.cars.map((c) => {
          const job = state.maintenance.find((m) => m.id === action.id);
          return job && c.id === job.carId && c.status === 'maintenance' ? { ...c, status: 'available' } : c;
        }),
      };
    case 'car/add': {
      const id = Math.max(0, ...state.cars.map((c) => c.id)) + 1;
      // New cars show at the office until the tracker sends a position
      return { ...state, cars: [...state.cars, { id, status: 'available', speed: 0, lat: 25.2854, lng: 51.531, ...action.payload }] };
    }
    case 'car/immobilize':
      return { ...state, cars: state.cars.map((c) => (c.id === action.id ? { ...c, blocked: !c.blocked } : c)) };
    case 'auth/login':
      return { ...state, session: { userId: action.userId } };
    case 'auth/logout':
      return { ...state, session: null };
    case 'user/add': {
      const id = Math.max(0, ...state.users.map((u) => u.id)) + 1;
      return { ...state, users: [...state.users, { id, active: true, ...action.payload }] };
    }
    case 'user/update':
      return { ...state, users: state.users.map((u) => (u.id === action.id ? { ...u, ...action.changes } : u)) };
    case 'company/add': {
      const id = Math.max(0, ...state.companies.map((c) => c.id)) + 1;
      const { owner, ...company } = action.payload;
      const uid = Math.max(0, ...state.users.map((u) => u.id)) + 1;
      return {
        ...state,
        companies: [...state.companies, { id, carsUsed: 0, active: true, joined: new Date().toISOString(), ...company }],
        users: [...state.users, { id: uid, active: true, role: 'owner', companyId: id, ...owner }],
      };
    }
    case 'company/update':
      return { ...state, companies: state.companies.map((c) => (c.id === action.id ? { ...c, ...action.changes } : c)) };
    case 'demo/reset':
      return sampleState;
    default:
      return state;
  }
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  }, [state]);
  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  return useContext(StoreContext);
}

export function useSession() {
  const { state } = useStore();
  const user = state.session && state.users.find((u) => u.id === state.session.userId && u.active);
  const company = user?.companyId ? state.companies.find((c) => c.id === user.companyId) : null;
  return { user, company };
}

export function useLookups() {
  const { state } = useStore();
  const car = (id) => state.cars.find((c) => c.id === id);
  const renter = (id) => state.renters.find((r) => r.id === id);
  const carName = (id) => { const c = car(id); return c ? `${c.make} ${c.model} ${c.plate}` : '—'; };
  const openContract = (carId) => state.contracts.find((c) => c.carId === carId && c.status === 'open');
  const isOverdue = (contract) => contract.status === 'open' && new Date(contract.end) < new Date();
  // Car status shown on screen: a rented car whose contract end has passed is "overdue"
  const statusOf = (c) => {
    const k = c.status === 'rented' ? openContract(c.id) : null;
    return k && isOverdue(k) ? 'overdue' : c.status;
  };
  return { car, renter, carName, openContract, isOverdue, statusOf };
}

export function useCan() {
  const { user } = useSession();
  return (action) => canDo(user?.role, action);
}
