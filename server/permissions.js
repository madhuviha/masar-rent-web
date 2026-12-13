// Module permissions. Each role has a level per module: none, view or edit.
// Owner always has everything. The owner can change the other roles.
export const MODULES = [
  ['dashboard', 'Dashboard'], ['map', 'Live map'], ['alerts', 'Alerts'],
  ['cars', 'Cars'], ['contracts', 'Contracts'], ['renters', 'Renters'],
  ['invoices', 'Invoices'], ['maintenance', 'Maintenance'], ['reports', 'Reports'],
  ['users', 'Users'], ['audit', 'Audit log'],
];
export const MODULE_KEYS = MODULES.map(([k]) => k);
export const LEVELS = ['none', 'view', 'edit'];
export const EDITABLE_ROLES = ['manager', 'staff', 'accountant'];
export const COMPANY_ROLES = ['owner', ...EDITABLE_ROLES];

const all = (level) => Object.fromEntries(MODULE_KEYS.map((m) => [m, level]));

export const DEFAULT_PERMISSIONS = {
  manager: { ...all('edit'), audit: 'view' },
  staff: { ...all('none'), dashboard: 'view', map: 'edit', alerts: 'view', cars: 'view', contracts: 'edit', renters: 'edit', maintenance: 'edit' },
  accountant: { ...all('none'), dashboard: 'view', invoices: 'edit', reports: 'view', contracts: 'view' },
};

export function permissionsFor(role, companyPerms) {
  if (role === 'owner') return all('edit');
  if (role === 'superadmin') return all('none');
  const saved = companyPerms?.[role] || {};
  const base = DEFAULT_PERMISSIONS[role] || all('none');
  return Object.fromEntries(MODULE_KEYS.map((m) => [m, LEVELS.includes(saved[m]) ? saved[m] : base[m]]));
}

export const allows = (perms, module, level = 'view') => {
  const have = LEVELS.indexOf(perms?.[module] || 'none');
  return have >= LEVELS.indexOf(level);
};

// Clean a permissions object sent by the browser
export function cleanPermissions(input) {
  const out = {};
  for (const role of EDITABLE_ROLES) {
    out[role] = {};
    for (const m of MODULE_KEYS) {
      const v = input?.[role]?.[m];
      out[role][m] = LEVELS.includes(v) ? v : DEFAULT_PERMISSIONS[role][m];
    }
  }
  return out;
}
