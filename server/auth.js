import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { get, run, all } from './db.js';
import { permissionsFor } from './permissions.js';

export const SESSION_HOURS = 12;
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;
export const COOKIE = 'masar_session';

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const newToken = () => crypto.randomBytes(32).toString('base64url');
const inHours = (h) => new Date(Date.now() + h * 3600e3).toISOString();

export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }

// Password rule: 8+ characters with a letter and a number, not the email
export function checkPassword(pw, email = '') {
  if (typeof pw !== 'string' || pw.length < 8) return 'Password must be at least 8 characters';
  if (pw.length > 128) return 'Password is too long';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password needs at least one letter and one number';
  if (email && pw.toLowerCase().includes(email.split('@')[0].toLowerCase())) return 'Password must not contain your email name';
  return null;
}
export const hashPassword = (pw) => bcrypt.hash(pw, 12);
// Same timing whether the user exists or not
const DUMMY = bcrypt.hashSync('not-a-real-password-1', 12);

export function audit(req, { action, summary = '', target = null, companyId, user, ok = true }) {
  const u = user ?? req?.user;
  run('INSERT INTO audit_log (company_id, user_id, user_name, action, target, summary, ip, ok) VALUES (?,?,?,?,?,?,?,?)', [
    companyId !== undefined ? companyId : (u?.company_id ?? null), u?.id ?? null, u ? `${u.name} (${u.email})` : null,
    action, target, String(summary).slice(0, 500), req?.ip ?? null, ok ? 1 : 0,
  ]);
}

export async function login(req, email, password) {
  const user = get('SELECT * FROM users WHERE email = ?', [String(email || '').trim()]);
  const now = new Date().toISOString();
  if (user?.locked_until && user.locked_until > now) {
    audit(req, { action: 'auth.login', summary: 'Blocked: account locked', user, ok: false });
    throw new HttpError(429, `Too many wrong passwords. Try again after ${LOCK_MINUTES} minutes or reset your password.`);
  }
  const ok = await bcrypt.compare(String(password || ''), user?.password_hash || DUMMY);
  if (!user || !ok) {
    if (user) {
      const fails = user.failed_logins + 1;
      const lock = fails >= MAX_FAILS ? new Date(Date.now() + LOCK_MINUTES * 60e3).toISOString() : null;
      run('UPDATE users SET failed_logins = ?, locked_until = ? WHERE id = ?', [lock ? 0 : fails, lock, user.id]);
      audit(req, { action: 'auth.login', summary: lock ? 'Wrong password, account locked 15 min' : `Wrong password (${fails}/${MAX_FAILS})`, user, ok: false });
    } else {
      audit(req, { action: 'auth.login', summary: `Unknown email ${String(email).slice(0, 80)}`, companyId: null, ok: false });
    }
    throw new HttpError(401, 'Email or password is wrong');
  }
  if (!user.active) throw new HttpError(403, 'This account is disabled. Ask your manager.');
  if (user.company_id) {
    const c = get('SELECT active FROM companies WHERE id = ?', [user.company_id]);
    if (!c?.active) throw new HttpError(403, 'This company is paused. Contact Al Masar.');
  }
  run('UPDATE users SET failed_logins = 0, locked_until = NULL, last_login = ? WHERE id = ?', [now, user.id]);
  const token = newToken();
  run('INSERT INTO sessions (token_hash, user_id, expires_at, ip, user_agent) VALUES (?,?,?,?,?)', [sha256(token), user.id, inHours(SESSION_HOURS), req.ip, String(req.get('user-agent') || '').slice(0, 200)]);
  audit(req, { action: 'auth.login', summary: 'Signed in', user });
  return token;
}

export function sessionUser(token) {
  if (!token) return null;
  const row = get(`SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?`, [sha256(token), new Date().toISOString()]);
  if (!row || !row.active) return null;
  if (row.company_id && !get('SELECT active FROM companies WHERE id = ?', [row.company_id])?.active) return null;
  return row;
}
export const endSession = (token) => token && run('DELETE FROM sessions WHERE token_hash = ?', [sha256(token)]);
export const endAllSessions = (userId) => run('DELETE FROM sessions WHERE user_id = ?', [userId]);

// Middleware: needs a signed-in user
export function requireUser(req, res, next) {
  const user = sessionUser(req.cookies?.[COOKIE]);
  if (!user) return next(new HttpError(401, 'Please sign in'));
  req.user = user;
  if (user.company_id) {
    const c = get('SELECT permissions FROM companies WHERE id = ?', [user.company_id]);
    req.perms = permissionsFor(user.role, JSON.parse(c.permissions || '{}'));
  } else req.perms = permissionsFor(user.role);
  next();
}
export const requireSuper = (req, res, next) => (req.user?.role === 'superadmin' ? next() : next(new HttpError(403, 'Super admin only')));

// Invite / reset links. Only the hash is stored.
export function createEmailToken(userId, kind) {
  const token = newToken();
  run('UPDATE email_tokens SET used = 1 WHERE user_id = ? AND kind = ? AND used = 0', [userId, kind]);
  run('INSERT INTO email_tokens (token_hash, user_id, kind, expires_at) VALUES (?,?,?,?)', [sha256(token), userId, kind, inHours(kind === 'invite' ? 72 : 1)]);
  return token;
}
export function readEmailToken(token) {
  return get(`SELECT t.*, u.email, u.name FROM email_tokens t JOIN users u ON u.id = t.user_id
    WHERE t.token_hash = ? AND t.used = 0 AND t.expires_at > ?`, [sha256(String(token || '')), new Date().toISOString()]);
}
export async function setPassword(userId, password) {
  run('UPDATE users SET password_hash = ?, password_changed_at = ?, failed_logins = 0, locked_until = NULL WHERE id = ?', [await hashPassword(password), new Date().toISOString(), userId]);
  endAllSessions(userId);
}
export const useEmailToken = (token) => run('UPDATE email_tokens SET used = 1 WHERE token_hash = ?', [sha256(token)]);

export const cleanup = () => {
  const now = new Date().toISOString();
  run('DELETE FROM sessions WHERE expires_at < ?', [now]);
  run('DELETE FROM email_tokens WHERE expires_at < ? OR used = 1', [now]);
};
export { all };
