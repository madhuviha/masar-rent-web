import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { canDo } from './roles.js';

const StoreContext = createContext(null);
const EMPTY = { rates: { extraKm: 0.5, lateHour: 25, fuelPer10: 15 }, cars: [], renters: [], contracts: [], invoices: [], maintenance: [], alerts: [], nextNumbers: {} };

// All calls to the Masar Rent server go through here
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: { 'x-masar': '1', ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const err = new Error(json?.error || (res.status >= 500 ? 'Server is not answering. Is it running?' : 'Request failed'));
    err.status = res.status;
    if (res.status === 401) window.dispatchEvent(new Event('masar:signed-out'));
    throw err;
  }
  return json;
}

export function StoreProvider({ children }) {
  const [me, setMe] = useState(undefined); // undefined = loading, null = signed out
  const [data, setData] = useState(EMPTY);
  const [toast, setToast] = useState(null);

  const notify = useCallback((text, tone = 'ok') => {
    setToast({ text, tone, id: Date.now() });
  }, []);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); }, [toast]);

  const refresh = useCallback(async () => {
    try {
      const m = await api('/me');
      setMe(m);
      setData(m.company ? { ...EMPTY, ...(await api('/state')) } : EMPTY);
    } catch (e) {
      setMe(null);
      if (e.status !== 401) notify(e.message, 'bad');
    }
  }, [notify]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const out = () => { setMe(null); setData(EMPTY); };
    window.addEventListener('masar:signed-out', out);
    return () => window.removeEventListener('masar:signed-out', out);
  }, []);

  // Send a change to the server. Returns { ok, error } so forms can show the message.
  const dispatch = useCallback(async ({ type, id, payload }) => {
    try {
      setData({ ...EMPTY, ...(await api('/action', { method: 'POST', body: { type, id, payload } })) });
      return { ok: true };
    } catch (e) {
      notify(e.message, 'bad');
      return { ok: false, error: e.message };
    }
  }, [notify]);

  const signOut = useCallback(async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* already out */ }
    setMe(null); setData(EMPTY);
    window.location.hash = '/';
  }, []);

  const value = useMemo(() => ({
    me, refresh, dispatch, signOut, notify, toast,
    state: { ...data, company: me?.company || { name: 'Masar Rent', city: '', currency: 'QAR' } },
  }), [me, data, refresh, dispatch, signOut, notify, toast]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  return useContext(StoreContext);
}

export function useSession() {
  const { me } = useStore();
  return { user: me?.user, company: me?.company, permissions: me?.permissions || {} };
}

export function useCan() {
  const { permissions } = useSession();
  return (action) => canDo(permissions, action);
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
