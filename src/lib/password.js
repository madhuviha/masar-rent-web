// Same rules as the server (server/auth.js checkPassword), shown live while typing
export function passwordProblems(pw = '', email = '') {
  const name = (email.split('@')[0] || '').toLowerCase();
  return [
    { text: 'At least 8 characters', ok: pw.length >= 8 },
    { text: 'At least one letter and one number', ok: /[A-Za-z]/.test(pw) && /\d/.test(pw) },
    { text: 'Does not contain your email name', ok: !pw || !name || !pw.toLowerCase().includes(name) },
  ];
}
