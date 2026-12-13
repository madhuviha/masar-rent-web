// Rental charge calculation. All amounts in QAR.

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

export const fmtMoney = (n) => `QAR ${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const fmtDay = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

export function rentalDays(start, end) {
  return Math.max(1, Math.ceil((new Date(end) - new Date(start)) / DAY));
}

// Returns { days, kmIncluded, kmUsed, extraKm, lateHours, fuelSteps, lines, total }
export function calcCharges(contract, ret, rates) {
  const days = rentalDays(contract.start, contract.end);
  const kmIncluded = days * contract.kmPerDay;
  const kmUsed = Math.max(0, Number(ret.odoIn) - contract.odoOut);
  const extraKm = Math.max(0, kmUsed - kmIncluded);
  const lateMs = new Date(ret.returnedAt) - new Date(contract.end);
  // 1 hour grace time before late charges start
  const lateHours = lateMs > HOUR ? Math.ceil(lateMs / HOUR) : 0;
  const fuelSteps = Math.max(0, Math.ceil((contract.fuelOut - Number(ret.fuelIn)) / 10));

  const lines = [[`Rent ${days} day${days > 1 ? 's' : ''} × ${contract.dailyRate}`, days * contract.dailyRate]];
  if (extraKm) lines.push([`Extra km ${extraKm} × ${rates.extraKm}`, +(extraKm * rates.extraKm).toFixed(2)]);
  if (lateHours) lines.push([`Late return ${lateHours} h × ${rates.lateHour}`, lateHours * rates.lateHour]);
  if (fuelSteps) lines.push([`Fuel ${fuelSteps * 10}% × ${rates.fuelPer10}`, fuelSteps * rates.fuelPer10]);
  const total = lines.reduce((s, [, v]) => s + v, 0);
  return { days, kmIncluded, kmUsed, extraKm, lateHours, fuelSteps, lines, total };
}

export const invoiceTotal = (inv) => inv.lines.reduce((s, [, v]) => s + v, 0);
