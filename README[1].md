# GODS OWN — Daily Lottery Result

A clean lottery-result website based on the requested design.

## Features
- Public customer page with today's result only.
- Result is automatically visible at 4:00 PM India time.
- Before 4:00 PM, customers see "Result will be announced at 4:00 PM."
- Admin login.
- Admin can enter/edit a result for a selected date.
- You can prepare tomorrow's result in advance.
- No public previous-results page.
- SQLite database.
- Responsive/mobile-friendly design.

## Run locally

1. Install Node.js 18+.
2. Open this folder in a terminal.
3. Copy `.env.example` to `.env`.
4. Change `ADMIN_PASSWORD`.
5. Run:

```bash
npm install
npm start
```

6. Open:
- Customer: http://localhost:3000
- Admin: http://localhost:3000/admin

## Important
This project is a technical website template. Make sure any lottery/gambling activity, publication, and operation complies with the laws and licensing requirements applicable to your location. Do not use the demo credentials in production.

For production, use HTTPS, a strong admin password, secure hosting, backups, and a production session/authentication setup.
