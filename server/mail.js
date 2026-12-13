// Email sending through your own mailbox (SMTP), e.g. Hostinger: noreply@almasar.qa
// Settings come from the .env file (see .env.example). The password is never in the code.
// If SMTP is not set, emails are printed in the server window instead.
import nodemailer from 'nodemailer';

const env = process.env;
const APP_URL = (env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');
const FROM = env.SMTP_FROM || env.SMTP_USER;
const ready = !!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

const transport = ready && nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: Number(env.SMTP_PORT || 465),
  secure: Number(env.SMTP_PORT || 465) === 465, // 465 = SSL, 587 = STARTTLS
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
});

export const mailMode = ready ? `SMTP ${env.SMTP_HOST} as ${FROM}` : 'log only (no SMTP settings in .env)';

export async function checkMail() {
  if (!ready) return;
  try { await transport.verify(); console.log(`📧 Email ready: ${mailMode}`); }
  catch (e) { console.log(`⚠️  Email login failed (${e.message}). Check SMTP settings in .env. Links will also be printed here.`); }
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function html({ title, intro, button, link, note }) {
  return `<!doctype html><html><body style="margin:0;background:#F6F7FB;font-family:Segoe UI,Arial,sans-serif;color:#1F1B4D">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#fff;border-radius:14px;overflow:hidden" cellpadding="0" cellspacing="0">
<tr><td style="background:#1F1B4D;padding:18px 24px;color:#fff;font-weight:800;letter-spacing:2px">MASAR <span style="color:#F5B800">RENT</span></td></tr>
<tr><td style="padding:28px 24px">
<h1 style="margin:0 0 12px;font-size:22px">${esc(title)}</h1>
<p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#4A4870">${esc(intro)}</p>
<a href="${esc(link)}" style="display:inline-block;background:#F5B800;color:#1F1B4D;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:10px">${esc(button)}</a>
<p style="margin:22px 0 0;font-size:13px;color:#6B6A85;line-height:1.6">${esc(note)}<br>If the button does not work, copy this link:<br><span style="word-break:break-all;color:#1F1B4D">${esc(link)}</span></p>
</td></tr>
<tr><td style="padding:14px 24px;background:#F6F7FB;font-size:12px;color:#6B6A85">Al Masar · Doha, Qatar</td></tr>
</table></td></tr></table></body></html>`;
}

export async function sendMail({ to, subject, text, htmlBody }) {
  const line = '─'.repeat(60);
  if (!ready) {
    console.log(`\n${line}\n📧 EMAIL (not sent, log only)\nTo: ${to}\nSubject: ${subject}\n\n${text}\n${line}\n`);
    return;
  }
  try {
    await transport.sendMail({ from: `"Masar Rent" <${FROM}>`, to, subject, text, html: htmlBody });
    console.log(`📧 Sent "${subject}" to ${to}`);
  } catch (e) {
    // Don't lose the link if sending fails
    console.log(`\n${line}\n⚠️  EMAIL FAILED (${e.message})\nTo: ${to}\nSubject: ${subject}\n\n${text}\n${line}\n`);
  }
}

export function inviteEmail(user, token, companyName) {
  const link = `${APP_URL}/#/set-password?token=${token}`;
  const intro = `Hello ${user.name}, an account was made for you at ${companyName || 'Masar Rent'}. Click the button to set your password.`;
  const note = 'This link works once and is valid for 3 days.';
  return sendMail({
    to: user.email, subject: 'Your Masar Rent account',
    text: `${intro}\n\n${link}\n\n${note}`,
    htmlBody: html({ title: 'Welcome to Masar Rent', intro, button: 'Set my password', link, note }),
  });
}

export function resetEmail(user, token) {
  const link = `${APP_URL}/#/set-password?token=${token}`;
  const intro = `Hello ${user.name}, we got a request to reset your password. Click the button to choose a new one.`;
  const note = 'This link works once and is valid for 1 hour. If you did not ask for this, ignore this email; your password stays the same.';
  return sendMail({
    to: user.email, subject: 'Reset your Masar Rent password',
    text: `${intro}\n\n${link}\n\n${note}`,
    htmlBody: html({ title: 'Reset your password', intro, button: 'Set a new password', link, note }),
  });
}
