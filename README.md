# Sweety

A blood glucose tracker. A patient records up to four readings a day and sees daily and monthly reports. A doctor can view the reports of patients who share with them.

**Stack:** React 19 + Vite, Node.js + Express 5, PostgreSQL, and optionally Redis + BullMQ.

![The day page, with one test strip per time slot](docs/screenshots/02-day.png)

## Run it

You need Node.js 20.19 or newer.

### 1. Install

```bash
npm install
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
```

Set `JWT_SECRET` in `.env` to any long random string. The other defaults work as they are.

### 2. Set up the database

Pick one way to get PostgreSQL:

| You have | Do this |
| --- | --- |
| Docker | `docker compose up -d db redis` |
| Neither Docker nor PostgreSQL | `npm run db:local` and leave it running. It starts a real PostgreSQL from npm and keeps its data in `.pgdata/`. |
| Your own PostgreSQL | Create two databases and put their URLs in `DATABASE_URL` and `TEST_DATABASE_URL`. |

Then create the tables and the demo accounts:

```bash
npm run db:seed
```

For the tables without demo data, run `npm run db:migrate`.

### 3. Start the server and client

```bash
npm run dev
```

Open <http://localhost:5173>. The API runs on port 4000. To start them separately, use `npm run dev -w server` and `npm run dev -w client`.

| Demo account | Email | Password |
| --- | --- | --- |
| Patient | `demo@sweety.app` | `Demo@1234` |
| Doctor | `doctor@sweety.app` | `Demo@1234` |

### 4. Run the tests

```bash
npm test                  # everything
npm test -w server        # API tests, need PostgreSQL running
npm test -w client        # reading form tests
```

The server tests delete all data in `TEST_DATABASE_URL`, and refuse to start if it equals `DATABASE_URL`.

### Optional: Redis and reminders

Set `REDIS_URL=redis://localhost:6379` in `.env` to turn on report caching. The daily reminder job also needs Redis and runs as its own process:

```bash
npm run worker            # runs on the REMINDER_CRON schedule, 21:00 by default
npm run reminders:run     # runs the job once now, no Redis needed
```

### Optional: everything in Docker

```bash
docker compose up --build
docker compose exec server node server/src/db/seed.js --force
```

Open <http://localhost:8080>.

## What is included

| Required | Where to look |
| --- | --- |
| Sign up and log in, bcrypt hashes | `server/src/services/users.js`, `server/src/middleware/auth.js` |
| Add, view, edit and delete readings | `server/src/services/readings.js`, `client/src/pages/DayPage.jsx` |
| Validation with clear messages | `server/src/lib/validation.js`, `client/src/components/ReadingForm.jsx` |
| Daily, month-to-date and monthly reports | `server/src/services/reports.js`, `client/src/components/ReportView.jsx` |

| Bonus | Where to look |
| --- | --- |
| Pagination | `GET /api/readings?page=1&limit=20`, History page |
| Line chart | `client/src/components/MonthChart.jsx` |
| Docker | `docker-compose.yml` |
| Frontend tests | `client/tests/ReadingForm.test.jsx` |
| Redis cache, cleared when a reading changes | `server/src/lib/cache.js` |
| BullMQ reminder job | `server/src/worker.js`, `server/src/services/reminders.js` |
| Doctor role | `server/src/routes/doctor.js`, `client/src/pages/DoctorPage.jsx` |

## API

All paths start with `/api`. Errors look like `{ "message": "...", "field": "value" }`, where `field` names the form input when there is one.

| Method and path | Who | Purpose |
| --- | --- | --- |
| `POST /auth/register`, `/auth/login`, `/auth/logout` | Anyone | Start or end a session |
| `GET /auth/me` | Logged in | The current user |
| `GET /readings?page=1&limit=20` | Patient | Own readings, newest first |
| `POST /readings` | Patient | Add `{ date, slot, value }` |
| `GET`, `PUT`, `DELETE /readings/:id` | Patient | View, change or delete one |
| `GET /reports/:type?date=2026-10-15` | Patient | `daily`, `month-to-date` or `monthly` |
| `GET /reminders` | Patient | The latest 7 reminders |
| `PUT`, `DELETE /my-doctor` | Patient | Start or stop sharing with a doctor |
| `GET /doctor/patients` | Doctor | Patients who share with this doctor |
| `GET /doctor/patients/:id/reports/:type?date=` | Doctor | A patient's report |

Slots are `fasting`, `after_breakfast`, `after_lunch` and `after_dinner`.

### Sessions

Sessions use signed, seven-day JWTs in HttpOnly cookies and matching PostgreSQL
records. Logout revokes only the current session; other logins remain active.
Expired database sessions are removed when a new session is created.

Run `npm run db:migrate` before starting the updated server on an existing
database. Cookies issued before server-side sessions were introduced are no
longer accepted, so existing users must sign in again. Passwords are limited to
72 UTF-8 bytes on both registration and login because of bcrypt's input limit.

## Screenshots

| | |
| --- | --- |
| ![A validation error](docs/screenshots/03-validation.png) | ![The slot is already taken](docs/screenshots/04-duplicate-slot.png) |
| ![The day already has four readings](docs/screenshots/05-max-four.png) | ![Daily report](docs/screenshots/08-report-daily.png) |
| ![Month-to-date report](docs/screenshots/06-report-month-to-date.png) | ![Monthly report](docs/screenshots/07-report-monthly.png) |
| ![Empty report](docs/screenshots/09-report-empty.png) | ![History](docs/screenshots/10-history.png) |
| ![Sharing and reminders](docs/screenshots/11-sharing.png) | ![Doctor view](docs/screenshots/12-doctor.png) |

There are phone-sized ones too: [day](docs/screenshots/13-mobile-day.png), [reports](docs/screenshots/14-mobile-reports.png).

## Notes

### Assumptions

- **"Today" is the patient's today.** The browser sends its timezone, so the future-date rule is right wherever the patient is. The reminder job uses `APP_TIMEZONE` for everyone.
- **The 4-a-day limit follows from the slots.** Four slots with one reading each can never exceed four. When a day is full, the "only 4 readings per day" message is shown. Otherwise a taken slot gets the "already have" message. A unique constraint in the database enforces this even when two requests arrive together.
- **"Monthly" is the month before the selected date**, as in the assignment's example. The UI calls it "Previous month" to make that clear.
- **Patients choose their doctor.** The assignment does not say who assigns patients, so the patient adds a doctor by email and can stop at any time. Doctors only see reports and cannot change anything.
- **Anyone can register as a doctor.** They see nothing until a patient shares with them. A real product would verify doctors.
- **Target ranges are general guidance**, not medical advice: 70–130 mg/dl fasting and 70–180 after meals.
- **Redis is optional.** If it is missing or down, reports come straight from PostgreSQL.

### With more time

- Password reset, email verification and doctor verification.
- Personal target ranges, set by the doctor.
- Send reminders by email or push. Today they are logged and shown on the Sharing page.
- A timezone per user for the reminder job.
- End-to-end tests in a browser. CI runs the current tests and starts the Docker setup on every push.
- Versioned migrations in place of one repeatable `schema.sql`.
