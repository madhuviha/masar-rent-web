// Who can see and do what. Super admin = Al Masar (platform owner).
export const ROLES = {
  superadmin: { label: 'Super admin', desc: 'Al Masar team. Manages all rental companies.' },
  owner: { label: 'Owner', desc: 'Full access to the company, including users.' },
  manager: { label: 'Manager', desc: 'All operations and users. No company settings.' },
  staff: { label: 'Counter staff', desc: 'Cars, contracts, renters and check-in.' },
  accountant: { label: 'Accountant', desc: 'Invoices and reports only.' },
};
export const COMPANY_ROLES = ['owner', 'manager', 'staff', 'accountant'];

const PAGES = {
  owner: ['dashboard', 'map', 'alerts', 'cars', 'contracts', 'renters', 'invoices', 'maintenance', 'reports', 'users'],
  manager: ['dashboard', 'map', 'alerts', 'cars', 'contracts', 'renters', 'invoices', 'maintenance', 'reports', 'users'],
  staff: ['dashboard', 'map', 'alerts', 'cars', 'contracts', 'renters', 'maintenance'],
  accountant: ['dashboard', 'invoices', 'reports'],
  superadmin: ['companies', 'allusers'],
};
const ACTIONS = {
  owner: ['car.add', 'car.block', 'contract.add', 'contract.checkin', 'renter.add', 'renter.block', 'invoice.pay', 'maintenance.done', 'users.manage'],
  manager: ['car.add', 'car.block', 'contract.add', 'contract.checkin', 'renter.add', 'renter.block', 'invoice.pay', 'maintenance.done', 'users.manage'],
  staff: ['contract.add', 'contract.checkin', 'renter.add', 'maintenance.done'],
  accountant: ['invoice.pay'],
  superadmin: [],
};
export const pagesFor = (role) => PAGES[role] || [];
export const canDo = (role, action) => (ACTIONS[role] || []).includes(action);
