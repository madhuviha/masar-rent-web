// Make the first super admin.  Run:  npm run create-admin
// You type the password yourself; it is not shown on screen and only a hash is saved.
import readline from 'node:readline';
import net from 'node:net';

// The server keeps the database in memory, so it must be stopped first
const busy = await new Promise((res) => {
  const sock = net.connect(Number(process.env.PORT || 8787), '127.0.0.1');
  sock.once('connect', () => { sock.destroy(); res(true); });
  sock.once('error', () => res(false));
});
if (busy) { console.log('The Masar Rent server is running. Stop it first (Ctrl+C), then run this again.'); process.exit(1); }


const { get, run, flush } = await import('./db.js');
const { checkPassword, hashPassword } = await import('./auth.js');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY, prompt: '' });
// Line queue: works when typing and when lines are pasted or piped in
const queue = []; let waiting = null; let muted = false;
rl.on('line', (l) => { if (waiting) { const w = waiting; waiting = null; w(l); } else queue.push(l); });
const orig = rl._writeToOutput?.bind(rl);
if (orig) rl._writeToOutput = (str) => orig(muted && !/[\r\n]/.test(str) ? '*'.repeat(str.length) : str);
function ask(q, hidden = false) {
  process.stdout.write(q);
  muted = hidden;
  return new Promise((res) => {
    const done = (l) => { muted = false; if (hidden) process.stdout.write('\n'); res(hidden ? l : l.trim()); };
    if (queue.length) done(queue.shift()); else waiting = done;
  });
}
const askHidden = (q) => ask(q, true);

const name = await ask('Super admin name: ');
const email = (await ask('Super admin email: ')).toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { console.log('Email is not valid'); process.exit(1); }
if (get('SELECT id FROM users WHERE email = ?', [email])) { console.log('This email already has an account'); process.exit(1); }
const pw = await askHidden('Password (8+ characters, letters and numbers): ');
const bad = checkPassword(pw, email);
if (bad) { console.log(bad); process.exit(1); }
if (pw !== await askHidden('Type the password again: ')) { console.log('Passwords do not match'); process.exit(1); }
rl.close();

run('INSERT INTO users (company_id, name, email, role, password_hash, password_changed_at) VALUES (NULL,?,?,?,?,?)',
  [name || 'Super admin', email, 'superadmin', await hashPassword(pw), new Date().toISOString()]);
run("INSERT INTO audit_log (user_name, action, summary) VALUES (?, 'user.create_superadmin', 'Created from command line')", [`${name} (${email})`]);
flush();
console.log(`\n✅ Super admin ${email} created. Start the app with: npm run dev\n`);
process.exit(0);
