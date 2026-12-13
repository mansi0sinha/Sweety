# Sweety — Blood Glucose Tracker

Sweety is a small full-stack app for recording glucose readings, reviewing daily summaries, and viewing date-based reports. Each account can only access its own readings.

## Features

- Email/password registration and login with bcrypt password hashes and expiring JWTs.
- Authenticated reading history, add, edit, and delete operations.
- Four daily slots: Morning (fasting), After breakfast, After lunch, and After dinner.
- Validation for required values, 40–600 mg/dL whole-number readings, future dates, duplicate slots, and the four-per-day limit.
- Daily, month-to-date, and previous-month reports with highest, lowest, average, count, and reading rows.
- Responsive dashboard with empty, loading, error, and success states.
- The public landing/auth example card is labeled as illustrative; signed-in readings and reports come from PostgreSQL APIs.

## Technology

React, React Router, Vite, JavaScript, CSS, Node.js, Express, PostgreSQL, `pg`, bcrypt, JWT (`jsonwebtoken`), dotenv, cors, Jest, and Supertest.

## Project structure

```text
client/
  src/                 Landing, auth, Today, History, Reports, and styles
  vite.config.js       Vite dev server and /api proxy
server/
  config/db.js         PostgreSQL connection pool
  controllers/         Authentication, readings, and reports
  middleware/          JWT authentication
  routes/              Express API routes
  scripts/seed.js      Idempotent demo data seeder
  test/api.test.js     Jest/Supertest API tests (no dev DB writes)
```

## Prerequisites

- Node.js 20.19+ or 22.12+ (required by Vite 7).
- PostgreSQL running locally, with database `sweety_db` and the existing `users` and `readings` tables.

The application does not run migrations or create/alter tables. The existing schema was inspected and uses integer IDs and glucose values, a `date` reading date, `varchar` slot, generated IDs, `CURRENT_TIMESTAMP` for `created_at`, unique `users.email`, and unique `(readings.user_id, readings.reading_date, readings.slot)`.

For a fresh local database, the expected table shape is:

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR NOT NULL,
  email VARCHAR NOT NULL UNIQUE,
  password_hash VARCHAR NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE readings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  reading_date DATE NOT NULL,
  slot VARCHAR NOT NULL,
  value INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, reading_date, slot)
);
```

The schema above documents the existing structure; the application does not execute this SQL.

## Environment

Copy `server/.env.example` to `server/.env`, then set the PostgreSQL password and a long random JWT secret. The ignored local `server/.env` in this workspace has a generated `JWT_SECRET`; never commit it or share it. `APP_TIME_ZONE` defaults to `Asia/Kolkata` and controls future-date checks and default report dates.

Variables: `PORT`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `APP_TIME_ZONE`.

## Install and run

In two terminals, from the project root:

```powershell
cd server
npm install
npm run dev
```

```powershell
cd client
npm install
npm run dev
```

Open the Vite URL shown in the client terminal (normally `http://localhost:5173`). Vite proxies `/api` requests to Express on port 5000. To run a production frontend build, use `cd client; npm run build`.

## Demo account and seed

Run `cd server; npm run seed`. The script creates or updates only `demo@sweety.local`, hashes its password, and upserts its sample readings. It is safe to rerun and does not delete other users or readings.

- Email: `demo@sweety.local`
- Password: `SweetyDemo2026!`

This is a local assessment account only. Change/remove it before deploying anywhere public.

## API

JSON errors use `{ "message": "..." }`. Protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | No | API and database check |
| POST | `/api/auth/register` | No | Create account; returns user and JWT |
| POST | `/api/auth/login` | No | Verify credentials; returns user and JWT |
| GET | `/api/readings` | Yes | List the signed-in user's readings |
| POST | `/api/readings` | Yes | Add a reading (`reading_date`, `slot`, `value`) |
| PUT | `/api/readings/:id` | Yes | Update an owned reading |
| DELETE | `/api/readings/:id` | Yes | Delete an owned reading |
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Yes | Selected-date report and readings |
| GET | `/api/reports/month-to-date?date=YYYY-MM-DD` | Yes | Month start through selected date |
| GET | `/api/reports/previous-month?date=YYYY-MM-DD` | Yes | Full previous calendar month |

Reading slots are `fasting`, `after_breakfast`, `after_lunch`, and `after_dinner`. Reading validation errors return 400; duplicate slots return 409; missing or non-owned reading IDs return 404. Empty report responses use `empty: true`, `statistics: null`, and an empty `readings` array.

## Tests

Run `cd server; npm test`. Jest/Supertest exercises an in-memory PostgreSQL-shaped test double; it does not connect to or alter the development database. It covers auth, validation, user isolation, CRUD, concurrency behavior, and reports.

## Screenshots

### Landing page

![Sweety landing page](screenshots/Landing.png)

### Login

![Sweety login page](screenshots/Login.png)

### Dashboard

![Sweety dashboard](screenshots/Dashboard.png)

### Reading history

![Sweety reading history](screenshots/History.png)

### Reports

![Sweety reports](screenshots/Reports.png)

## Assumptions and limitations

- The local database already has the schema above and the confirmed unique constraints; no migration is run.
- Report date ranges are based on the supplied date. Previous-month reports handle year changes and varying month lengths.
- JWTs live in browser `sessionStorage` and expire after 12 hours by default. Sign out or token expiry returns the user to login.
- This tracker stores readings and shows arithmetic summaries; it does not interpret results or provide medical advice.
- Password reset, email verification, deployment setup, and clinical-range alerts are outside this assessment scope.

## Improvements with more time

- Add refresh-token or HttpOnly-cookie session handling, rate limiting, password reset, and email verification.
- Add database migrations and a deployment/CI workflow.
- Add exportable reports, accessibility review, and browser-level tests.
