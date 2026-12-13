// Email sending. For now emails are printed in the server window.
// Later: replace sendMail with SMTP (Hostinger mail) using settings from .env.
const APP_URL = process.env.APP_URL || 'http://localhost:5173';

export function sendMail({ to, subject, text }) {
  const line = '─'.repeat(60);
  console.log(`\n${line}\n📧 EMAIL (not sent, log only)\nTo: ${to}\nSubject: ${subject}\n\n${text}\n${line}\n`);
}

export function inviteEmail(user, token, companyName) {
  sendMail({
    to: user.email,
    subject: 'Your Masar Rent account',
    text: `Hello ${user.name},\n\nAn account was made for you at ${companyName || 'Masar Rent'}.\nSet your password here (valid for 3 days):\n${APP_URL}/#/set-password?token=${token}`,
  });
}

export function resetEmail(user, token) {
  sendMail({
    to: user.email,
    subject: 'Reset your Masar Rent password',
    text: `Hello ${user.name},\n\nUse this link to set a new password (valid for 1 hour):\n${APP_URL}/#/set-password?token=${token}\n\nIf you did not ask for this, you can ignore this email.`,
  });
}
