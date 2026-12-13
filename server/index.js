// Masar Rent API server.  Run: npm run server   (or npm run dev for both)
import './env.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import { get, all, run, transaction } from './db.js';
import {
  COOKIE, SESSION_HOURS, HttpError, audit, login, endSession, endAllSessions, requireUser, requireSuper,
  checkPassword, setPassword, createEmailToken, readEmailToken, useEmailToken, cleanup, sessionUser,
} from './auth.js';
import { MODULES, LEVELS, EDITABLE_ROLES, COMPANY_ROLES, DEFAULT_PERMISSIONS, permissionsFor, allows, cleanPermissions } from './permissions.js';
import { ACTIONS, emptyCompanyData } from './rentalActions.js';
import { inviteEmail, resetEmail, checkMail, mailMode } from './mail.js';
import { sampleState } from '../src/lib/sampleData.js';

const PORT = Number(process.env.PORT || 8787);
const PROD = process.env.NODE_ENV === 'production';
const PLANS = { Basic: 20, Pro: 50, Enterprise: 200 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const app = express();
app.set('trust proxy', 'loopback');
app.disable('x-powered-by');
app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' });
  next();
});
// Cross-site protection: every change must come from our own page (custom header + SameSite cookie)
app.use('/api', (req, res, next) => {
  if (req.method !== 'GET' && req.get('x-masar') !== '1') return next(new HttpError(403, 'Bad request origin'));
  res.set('Cache-Control', 'no-store');
  next();
});

// Simple limit for sign-in and reset: 20 tries per 10 minutes per IP
const hits = new Map();
function limit(req, res, next) {
  const key = `${req.ip}:${req.path}`;
  const now = Date.now();
  const h = (hits.get(key) || []).filter((t) => now - t < 600e3);
  if (h.length >= 20) return next(new HttpError(429, 'Too many tries. Wait 10 minutes.'));
  h.push(now); hits.set(key, h); next();
}

const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, companyId: u.company_id, active: !!u.active,
  lastLogin: u.last_login, hasPassword: !!u.password_hash, locked: !!(u.locked_until && u.locked_until > new Date().toISOString()),
  companyName: u.company_name,
});
const companyRow = (id) => get('SELECT * FROM companies WHERE id = ?', [id]);

// ---------- Auth ----------
app.post('/api/auth/login', limit, ah(async (req, res) => {
  const token = await login(req, req.body?.email, req.body?.password);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'strict', secure: PROD, maxAge: SESSION_HOURS * 3600e3, path: '/' });
  res.json({ ok: true });
}));

app.post('/api/auth/logout', (req, res) => {
  const token = req.cookies?.[COOKIE];
  const u = sessionUser(token);
  if (u) audit(req, { action: 'auth.logout', summary: 'Signed out', user: u });
  endSession(token);
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
});

app.post('/api/auth/forgot', limit, (req, res) => {
  const email = String(req.body?.email || '').trim();
  const u = get('SELECT * FROM users WHERE email = ? AND active = 1', [email]);
  if (u) {
    resetEmail(u, createEmailToken(u.id, 'reset'));
    audit(req, { action: 'auth.reset_requested', summary: 'Asked for password reset link', user: u });
  }
  // Same answer always, so nobody can test which emails exist
  res.json({ ok: true, message: 'If this email has an account, a reset link was sent.' });
});

app.get('/api/auth/token', limit, (req, res, next) => {
  const t = readEmailToken(req.query.token);
  if (!t) return next(new HttpError(400, 'This link is not valid or has expired. Ask for a new one.'));
  res.json({ kind: t.kind, name: t.name, email: t.email });
});

app.post('/api/auth/set-password', limit, ah(async (req, res) => {
  const { token, password } = req.body || {};
  const t = readEmailToken(token);
  if (!t) throw new HttpError(400, 'This link is not valid or has expired. Ask for a new one.');
  const bad = checkPassword(password, t.email);
  if (bad) throw new HttpError(400, bad);
  await setPassword(t.user_id, password);
  useEmailToken(token);
  const u = get('SELECT * FROM users WHERE id = ?', [t.user_id]);
  audit(req, { action: t.kind === 'invite' ? 'auth.invite_accepted' : 'auth.password_reset', summary: t.kind === 'invite' ? 'Set first password' : 'Reset password with email link', user: u });
  res.json({ ok: true });
}));

app.post('/api/auth/change-password', requireUser, ah(async (req, res) => {
  const { current, password } = req.body || {};
  const bcrypt = (await import('bcryptjs')).default;
  if (!(await bcrypt.compare(String(current || ''), req.user.password_hash || ''))) {
    audit(req, { action: 'auth.password_change', summary: 'Wrong current password', ok: false });
    throw new HttpError(400, 'Current password is wrong');
  }
  const bad = checkPassword(password, req.user.email);
  if (bad) throw new HttpError(400, bad);
  if (current === password) throw new HttpError(400, 'New password must be different');
  await setPassword(req.user.id, password); // also signs out other devices
  audit(req, { action: 'auth.password_change', summary: 'Changed own password' });
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
}));

app.get('/api/me', requireUser, (req, res) => {
  const c = req.user.company_id ? companyRow(req.user.company_id) : null;
  res.json({
    user: publicUser(req.user),
    company: c && { id: c.id, name: c.name, city: c.city, plan: c.plan, carLimit: c.car_limit, currency: 'QAR' },
    permissions: req.perms,
  });
});

// ---------- Company rental data ----------
// Only send the parts this role may see
const NEEDS = {
  cars: ['dashboard', 'map', 'cars', 'contracts', 'maintenance', 'reports', 'invoices'],
  contracts: ['dashboard', 'contracts', 'reports', 'invoices', 'cars'],
  renters: ['dashboard', 'contracts', 'renters', 'invoices', 'map', 'cars'],
  invoices: ['dashboard', 'invoices', 'reports'],
  maintenance: ['maintenance'],
  alerts: ['dashboard', 'alerts'],
};
function visibleData(data, perms) {
  const out = { rates: data.rates, nextNumbers: data.nextNumbers };
  for (const [key, mods] of Object.entries(NEEDS)) out[key] = mods.some((m) => allows(perms, m)) ? data[key] : [];
  return out;
}
const needCompany = (req, res, next) => (req.user.company_id ? next() : next(new HttpError(403, 'Only for company accounts')));
const readData = (companyId) => ({ ...emptyCompanyData(), ...JSON.parse(companyRow(companyId).data || '{}') });

app.get('/api/state', requireUser, needCompany, (req, res) => res.json(visibleData(readData(req.user.company_id), req.perms)));

app.post('/api/action', requireUser, needCompany, (req, res) => {
  const { type, id, payload = {} } = req.body || {};
  const def = ACTIONS[type];
  if (!def) throw new HttpError(400, 'Unknown action');
  if (!allows(req.perms, def.module, def.level || 'edit')) {
    audit(req, { action: type, summary: `Not allowed (${def.module})`, ok: false });
    throw new HttpError(403, 'You do not have permission for this');
  }
  const c = companyRow(req.user.company_id);
  const data = readData(c.id);
  const { data: next, summary, target } = def.apply({ ...data, carLimit: c.car_limit }, payload, id);
  delete next.carLimit;
  transaction(() => {
    run('UPDATE companies SET data = ? WHERE id = ?', [JSON.stringify(next), c.id]);
    if (!def.quiet) audit(req, { action: type, summary, target });
  });
  res.json(visibleData(next, req.perms));
});

// ---------- Users (company) ----------
const canManage = (req) => allows(req.perms, 'users', 'edit');
function listUsers(where, params) {
  return all(`SELECT u.*, c.name AS company_name FROM users u LEFT JOIN companies c ON c.id = u.company_id ${where} ORDER BY u.company_id, u.id`, params).map(publicUser);
}

app.get('/api/users', requireUser, (req, res) => {
  if (req.user.role === 'superadmin') return res.json(listUsers('', []));
  if (!allows(req.perms, 'users')) throw new HttpError(403, 'You do not have permission for this');
  res.json(listUsers('WHERE u.company_id = ?', [req.user.company_id]));
});

app.post('/api/users', requireUser, (req, res) => {
  const sup = req.user.role === 'superadmin';
  if (!sup && !canManage(req)) throw new HttpError(403, 'You do not have permission for this');
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const role = req.body?.role;
  const companyId = sup ? (req.body?.companyId ? Number(req.body.companyId) : null) : req.user.company_id;
  if (name.length < 2 || name.length > 80) throw new HttpError(400, 'Enter the full name');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Enter a valid email');
  if (get('SELECT id FROM users WHERE email = ?', [email])) throw new HttpError(400, 'This email is already used');
  const roles = companyId ? COMPANY_ROLES : ['superadmin'];
  if (!roles.includes(role)) throw new HttpError(400, 'Choose a role');
  if (role === 'owner' && !sup && req.user.role !== 'owner') throw new HttpError(403, 'Only the owner can add another owner');
  if (companyId && !companyRow(companyId)) throw new HttpError(400, 'Company not found');
  const id = run('INSERT INTO users (company_id, name, email, role) VALUES (?,?,?,?)', [companyId, name, email, role]);
  inviteEmail({ name, email }, createEmailToken(id, 'invite'), companyId ? companyRow(companyId).name : 'Masar Rent (Al Masar team)');
  audit(req, { action: 'user.invite', summary: `Invited ${name} <${email}> as ${role}`, target: `user:${id}`, companyId });
  res.json(listUsers('WHERE u.id = ?', [id])[0]);
});

app.patch('/api/users/:id', requireUser, (req, res) => {
  const sup = req.user.role === 'superadmin';
  const u = get('SELECT * FROM users WHERE id = ?', [Number(req.params.id)]);
  if (!u || (!sup && u.company_id !== req.user.company_id)) throw new HttpError(404, 'User not found');
  if (!sup && !canManage(req)) throw new HttpError(403, 'You do not have permission for this');
  if (u.id === req.user.id) throw new HttpError(400, 'You cannot change your own account here. Use My account.');
  if (!sup && u.role === 'owner' && req.user.role !== 'owner') throw new HttpError(403, 'Only the owner can change an owner');
  const changes = []; const sets = []; const vals = [];
  const { name, role, active } = req.body || {};
  if (name !== undefined) {
    const n = String(name).trim(); if (n.length < 2) throw new HttpError(400, 'Enter the full name');
    if (n !== u.name) { sets.push('name = ?'); vals.push(n); changes.push(`name → ${n}`); }
  }
  if (role !== undefined && role !== u.role) {
    const roles = u.company_id ? COMPANY_ROLES : ['superadmin'];
    if (!roles.includes(role)) throw new HttpError(400, 'Choose a role');
    if (role === 'owner' && !sup && req.user.role !== 'owner') throw new HttpError(403, 'Only the owner can make an owner');
    sets.push('role = ?'); vals.push(role); changes.push(`role ${u.role} → ${role}`);
  }
  if (active !== undefined && !!active !== !!u.active) {
    sets.push('active = ?'); vals.push(active ? 1 : 0); changes.push(active ? 'enabled' : 'disabled');
  }
  if (sets.length) {
    run(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...vals, u.id]);
    if (active === false || (role !== undefined && role !== u.role)) endAllSessions(u.id);
    audit(req, { action: 'user.update', summary: `${u.name} <${u.email}>: ${changes.join(', ')}`, target: `user:${u.id}`, companyId: u.company_id });
  }
  res.json(listUsers('WHERE u.id = ?', [u.id])[0]);
});

app.post('/api/users/:id/send-reset', requireUser, (req, res) => {
  const sup = req.user.role === 'superadmin';
  const u = get('SELECT * FROM users WHERE id = ?', [Number(req.params.id)]);
  if (!u || (!sup && u.company_id !== req.user.company_id)) throw new HttpError(404, 'User not found');
  if (!sup && !canManage(req)) throw new HttpError(403, 'You do not have permission for this');
  const kind = u.password_hash ? 'reset' : 'invite';
  const token = createEmailToken(u.id, kind);
  if (kind === 'invite') inviteEmail(u, token, u.company_id ? companyRow(u.company_id).name : 'Masar Rent');
  else resetEmail(u, token);
  run('UPDATE users SET locked_until = NULL, failed_logins = 0 WHERE id = ?', [u.id]);
  audit(req, { action: 'user.send_reset', summary: `Sent ${kind === 'invite' ? 'invite' : 'password reset'} link to ${u.email}`, target: `user:${u.id}`, companyId: u.company_id });
  res.json({ ok: true, kind });
});

// ---------- Permissions ----------
app.get('/api/permissions', requireUser, needCompany, (req, res) => {
  const c = companyRow(req.user.company_id);
  const saved = JSON.parse(c.permissions || '{}');
  res.json({
    modules: MODULES, levels: LEVELS, roles: EDITABLE_ROLES, defaults: DEFAULT_PERMISSIONS,
    permissions: Object.fromEntries(EDITABLE_ROLES.map((r) => [r, permissionsFor(r, saved)])),
    canEdit: req.user.role === 'owner',
  });
});

app.put('/api/permissions', requireUser, needCompany, (req, res) => {
  if (req.user.role !== 'owner') throw new HttpError(403, 'Only the owner can change permissions');
  const c = companyRow(req.user.company_id);
  const before = JSON.parse(c.permissions || '{}');
  const next = cleanPermissions(req.body?.permissions);
  const diff = [];
  for (const r of EDITABLE_ROLES) for (const [m] of MODULES) {
    const a = permissionsFor(r, before)[m]; const b = next[r][m];
    if (a !== b) diff.push(`${r} ${m}: ${a} → ${b}`);
  }
  run('UPDATE companies SET permissions = ? WHERE id = ?', [JSON.stringify(next), c.id]);
  if (diff.length) audit(req, { action: 'permissions.update', summary: diff.join('; '), target: 'permissions' });
  res.json({ ok: true, changed: diff.length });
});

// ---------- Audit log ----------
app.get('/api/audit', requireUser, (req, res) => {
  const sup = req.user.role === 'superadmin';
  if (!sup && !allows(req.perms, 'audit')) throw new HttpError(403, 'You do not have permission for this');
  const where = []; const p = [];
  if (!sup) { where.push('a.company_id = ?'); p.push(req.user.company_id); }
  else if (req.query.company) { where.push('a.company_id = ?'); p.push(Number(req.query.company)); }
  if (req.query.q) { where.push('(a.summary LIKE ? OR a.user_name LIKE ? OR a.action LIKE ?)'); const q = `%${String(req.query.q).slice(0, 60)}%`; p.push(q, q, q); }
  if (req.query.type) { where.push('a.action LIKE ?'); p.push(`${String(req.query.type).slice(0, 30)}%`); }
  if (req.query.failed === '1') where.push('a.ok = 0');
  if (req.query.before) { where.push('a.id < ?'); p.push(Number(req.query.before)); }
  const rows = all(`SELECT a.*, c.name AS company_name FROM audit_log a LEFT JOIN companies c ON c.id = a.company_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY a.id DESC LIMIT 100`, p);
  res.json(rows.map((r) => ({ id: r.id, at: r.at, companyName: r.company_name, user: r.user_name, action: r.action, target: r.target, summary: r.summary, ip: r.ip, ok: !!r.ok })));
});

// ---------- Super admin: companies ----------
app.get('/api/admin/companies', requireUser, requireSuper, (req, res) => {
  const rows = all(`SELECT c.*, (SELECT COUNT(*) FROM users u WHERE u.company_id = c.id) AS users,
    (SELECT name || ' <' || email || '>' FROM users u WHERE u.company_id = c.id AND u.role = 'owner' ORDER BY id LIMIT 1) AS owner FROM companies c ORDER BY c.id`);
  res.json(rows.map((c) => ({ id: c.id, name: c.name, city: c.city, plan: c.plan, carLimit: c.car_limit, active: !!c.active, joined: c.created_at, users: c.users, owner: c.owner, carsUsed: (JSON.parse(c.data || '{}').cars || []).length })));
});

app.post('/api/admin/companies', requireUser, requireSuper, (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim(); const city = String(b.city || 'Doha').trim();
  const ownerName = String(b.ownerName || '').trim(); const ownerEmail = String(b.ownerEmail || '').trim().toLowerCase();
  if (name.length < 2) throw new HttpError(400, 'Enter the company name');
  if (!PLANS[b.plan]) throw new HttpError(400, 'Choose a plan');
  if (ownerName.length < 2) throw new HttpError(400, 'Enter the owner name');
  if (!EMAIL_RE.test(ownerEmail)) throw new HttpError(400, 'Enter a valid owner email');
  if (get('SELECT id FROM users WHERE email = ?', [ownerEmail])) throw new HttpError(400, 'This email is already used');
  let data = emptyCompanyData();
  if (b.demo) { const { rates, cars, renters, contracts, invoices, maintenance, alerts, nextNumbers } = sampleState; data = { rates, cars, renters, contracts, invoices, maintenance, alerts, nextNumbers }; }
  const { companyId, userId } = transaction(() => {
    const cid = run('INSERT INTO companies (name, city, plan, car_limit, data) VALUES (?,?,?,?,?)', [name, city, b.plan, PLANS[b.plan], JSON.stringify(data)]);
    const uid = run('INSERT INTO users (company_id, name, email, role) VALUES (?,?,?,?)', [cid, ownerName, ownerEmail, 'owner']);
    return { companyId: cid, userId: uid };
  });
  inviteEmail({ name: ownerName, email: ownerEmail }, createEmailToken(userId, 'invite'), name);
  audit(req, { action: 'company.create', summary: `Created company ${name} (${b.plan}${b.demo ? ', demo data' : ''}), owner ${ownerEmail}`, target: `company:${companyId}`, companyId });
  res.json({ id: companyId });
});

app.patch('/api/admin/companies/:id', requireUser, requireSuper, (req, res) => {
  const c = companyRow(Number(req.params.id));
  if (!c) throw new HttpError(404, 'Company not found');
  const changes = [];
  if (req.body?.plan !== undefined && req.body.plan !== c.plan) {
    if (!PLANS[req.body.plan]) throw new HttpError(400, 'Choose a plan');
    run('UPDATE companies SET plan = ?, car_limit = ? WHERE id = ?', [req.body.plan, PLANS[req.body.plan], c.id]);
    changes.push(`plan ${c.plan} → ${req.body.plan}`);
  }
  if (req.body?.active !== undefined && !!req.body.active !== !!c.active) {
    run('UPDATE companies SET active = ? WHERE id = ?', [req.body.active ? 1 : 0, c.id]);
    changes.push(req.body.active ? 'activated' : 'paused');
  }
  if (changes.length) audit(req, { action: 'company.update', summary: `${c.name}: ${changes.join(', ')}`, target: `company:${c.id}`, companyId: c.id });
  res.json({ ok: true });
});

// ---------- Errors + website ----------
app.use('/api', (req, res, next) => next(new HttpError(404, 'Not found')));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server' : err.message });
});

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { index: 'index.html' }));
}

if (!get('SELECT id FROM users WHERE role = ?', ['superadmin'])) {
  console.log('\n⚠️  No super admin yet. Stop the server and run:  npm run create-admin\n');
}
setInterval(cleanup, 3600e3).unref();
app.listen(PORT, '127.0.0.1', () => {
  console.log(`Masar Rent API on http://127.0.0.1:${PORT}  ·  Email: ${mailMode}`);
  checkMail();
});
