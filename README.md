# Masar Rent

Rental car platform by Al Masar: web app (React + Vite) and API server (Node + SQLite).

## First time on a computer

```
npm install
npm run create-admin     # type name, email and password for the super admin
npm run dev              # starts the server (8787) and the web app (5173)
```

Open http://localhost:5173 and sign in with the super admin.

## Accounts

| Role | Made by | Can do |
|---|---|---|
| Super admin | `npm run create-admin` | Companies, all users, full audit log |
| Owner | Super admin (Add company) | Everything in their company, users, permissions |
| Manager / Counter staff / Accountant | Owner or manager (Invite user) | What the owner allows in **Permissions** |

* New users get an invite link to set their own password (valid 3 days).
* Forgot password sends a reset link (valid 1 hour).
* Emails: copy `.env.example` to `.env` and fill in your mailbox (Hostinger SMTP). Without it, links are printed in the server window.
* 5 wrong passwords lock the account for 15 minutes.
* Every sign-in and change is saved in the **Audit log**.

## Files

* `server/` API: `auth.js` passwords and sessions, `permissions.js` module rights, `rentalActions.js` all rental changes, `db.js` database
* `server/data/masar-rent.db` the database (not in git, back it up)
* `src/pages/*.jsx` + `*.module.css` one file pair per page
