// Labels and checks for roles and module permissions.
// The server decides; these only hide what the user can't use.
export const ROLES = {
  superadmin: { label: 'Super admin', desc: 'Al Masar team. Manages all rental companies.' },
  owner: { label: 'Owner', desc: 'Full access, including users and permissions.' },
  manager: { label: 'Manager', desc: 'Runs daily work. Rights set by the owner.' },
  staff: { label: 'Counter staff', desc: 'Contracts, renters and check-in.' },
  accountant: { label: 'Accountant', desc: 'Invoices and reports.' },
};
export const COMPANY_ROLES = ['owner', 'manager', 'staff', 'accountant'];
const LEVEL = { none: 0, view: 1, edit: 2 };

const ACTION_MODULE = {
  'car.add': 'cars', 'car.block': 'map', 'contract.add': 'contracts', 'contract.checkin': 'contracts',
  'renter.add': 'renters', 'renter.block': 'renters', 'invoice.pay': 'invoices',
  'maintenance.done': 'maintenance', 'users.manage': 'users',
};
export const canDo = (perms, action) => (LEVEL[perms?.[ACTION_MODULE[action] || action]] || 0) >= 2;
export const canView = (perms, module) => (LEVEL[perms?.[module]] || 0) >= 1;

const COMPANY_PAGES = ['dashboard', 'map', 'alerts', 'cars', 'contracts', 'renters', 'invoices', 'maintenance', 'reports', 'users', 'audit'];
export function pagesFor(user, perms) {
  if (!user) return [];
  if (user.role === 'superadmin') return ['companies', 'allusers', 'audit', 'account'];
  const pages = COMPANY_PAGES.filter((p) => canView(perms, p));
  if (user.role === 'owner' || canView(perms, 'users')) pages.push('permissions');
  return [...pages, 'account'];
}
