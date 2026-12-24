# Renewal Tracker

A full-stack MERN application for tracking team renewals—domains, SSL certificates, cloud subscriptions, and software licenses—in one place. It highlights what has expired, what is due within the next 30 days, and total recurring yearly spend in INR (`₹`).

## Problem

Small engineering and operations teams frequently miss renewals for domains, SSL certificates, and cloud services, leading to unexpected downtime or surprise charges. Renewal Tracker centralizes renewal ownership, expiry dates, costs, and billing cycles with clear status indicators and one-click renewal advancement.

## Features

- **Authentication:** Register, login, and session persistence with JWT (`bcryptjs` password hashing and rate-limited auth routes).
- **Dashboard & Summary Cards:** Shows counts for **Expired**, **Due soon (30 days)**, **Active**, and **Yearly cost** (`monthly × 12 + yearly`, excluding `one-time`), plus a **Next up · Urgency queue** highlighting the top 3 urgent renewals.
- **Light & Dark Mode:** Toggleable daylight ice-blue and dusk-slate navy themes saved in `localStorage`.
- **Computed Status (Never Stored):** Every expiry date is normalized to UTC midnight and compared against today's UTC date via a single shared utility:
  - `expired`: before today
  - `due-soon`: today through day 30 (inclusive)
  - `active`: more than 30 days ahead
- **Search, Filter, Sort & Pagination:** Debounced search across name/vendor (regex-escaped on the server), type and status filters, sorting by `expiryDate`, `cost`, or `name` (`asc`/`desc`), and pagination (`limit` capped at 50).
- **Full CRUD + One-Click Renew:** Add, edit, delete (with confirmation modal), and advance renewal dates by one month or one year with month-end and leap-year clamping (e.g., `31 Jan 2026` → `28 Feb 2026`). Rejects renewing `one-time` items.
- **User Isolation:** Every `/api/renewals` query is scoped to the authenticated user; accessing another user's record returns `404`.
- **Responsive UI & Error Handling:** Plain CSS mobile-friendly layout, accessible input labels, field-level validation errors, loading/empty/error states, and automatic logout on `401`.

## Technologies Used

- **Backend:** Node.js (ES modules), Express 5, MongoDB (Atlas) with Mongoose 9, `zod`, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `dotenv`
- **Frontend:** React 19, Vite, React Router, plain CSS, `fetch`
- **Testing:** Jest (`--experimental-vm-modules`), Supertest, `mongodb-memory-server`

## Architecture

```mermaid
flowchart LR
  Browser["React Client (Vite + Router)"] -->|"fetch + Bearer JWT"| Api["Express API (/api)"]
  Api --> Middleware["helmet, cors, JSON, rateLimit, Zod, auth"]
  Middleware --> Controllers["Auth & Renewal Controllers"]
  Controllers --> Utils["Shared UTC Date/Status Utility"]
  Controllers --> Mongoose["Mongoose Models (User, Renewal)"]
  Mongoose --> DB["MongoDB Atlas"]
```

### Project Structure

```text
renewal-tracker/
├── server/
│   ├── src/
│   │   ├── config/        # env validation & MongoDB connection
│   │   ├── models/        # User & Renewal schemas
│   │   ├── routes/        # health, auth, renewals routes
│   │   ├── controllers/   # auth & renewal request handlers
│   │   ├── middleware/    # auth, validate, rateLimiters, errorHandler
│   │   ├── validators/    # Zod request & query schemas
│   │   ├── utils/         # AppError, JWT helpers, renewalDate utility
│   │   ├── app.js         # builds Express app (no listen, used by tests)
│   │   ├── server.js      # validates env, connects DB, listens
│   │   └── seed.js        # idempotent sample data script
│   ├── tests/             # Jest + Supertest + mongodb-memory-server tests
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── api/           # single fetch API client & token handling
│   │   ├── components/    # Navbar, ProtectedRoute, SummaryCards, StatusBadge, ConfirmModal
│   │   ├── context/       # AuthContext
│   │   ├── pages/         # Login, Register, Dashboard, RenewalForm, NotFound
│   │   ├── styles/        # plain responsive CSS
│   │   └── utils/         # INR currency & UTC date display formatters
│   └── .env.example
├── .gitignore
└── README.md
```

## Setup & Installation

### Prerequisites
- Node.js (current LTS, v20+ / tested on v22.17.0)
- npm
- A MongoDB Atlas cluster URI (or a local MongoDB instance)

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd renewal-tracker

cd server && npm install
cd ../client && npm install
```

### 2. Configure environment variables

Copy the example files and fill in your values:

**`server/.env`** (from `server/.env.example`):
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/renewal-tracker?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_ORIGIN=http://localhost:5173
```
*(The server exits immediately with a clear error message if any required variable is missing or `PORT` is invalid.)*

**`client/.env`** (from `client/.env.example`):
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. (Optional) Seed sample data

Loads a demo user and 12 sample renewals covering expired, due-soon, active, and one-time records (safe to re-run):

```bash
cd server
npm run seed
```

Demo credentials created by the seed script:
- **Email:** `demo@renewaltracker.local`
- **Password:** `DemoPass123!`

## Running & Testing

### Start backend
```bash
cd server
npm run dev       # auto-restarts with node --watch
# or: npm start
```

### Start frontend
```bash
cd client
npm run dev       # opens on http://localhost:5173
```

### Build frontend for production
```bash
cd client
npm run build
```

### Run backend tests
```bash
cd server
npm test
```

> **Note:** `server/tests/helpers/testDb.js` automatically reuses a locally installed Windows `mongod.exe` (`C:\Program Files\MongoDB\Server\*\bin\mongod.exe`) or `MONGOMS_SYSTEM_BINARY` when present, and falls back to `MongoMemoryServer.create()` otherwise.

## API Overview

Base prefix: `/api`

Success responses return `{ "data": ... }` (with `meta` for paginated lists). Errors return `{ "error": { "message": "...", "fields": {} } }` without stack traces.

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | No | Health check |
| `POST` | `/auth/register` | No (rate-limited) | Register user (`name`, `email`, `password` 8–72 chars); returns token & user |
| `POST` | `/auth/login` | No (rate-limited) | Login with email & password; returns token & user |
| `GET` | `/auth/me` | Bearer JWT | Get current authenticated user |
| `GET` | `/renewals` | Bearer JWT | List renewals (`search`, `type`, `status`, `sort`, `order`, `page`, `limit` max 50) |
| `GET` | `/renewals/summary` | Bearer JWT | Status counts (`expired`, `dueSoon`, `active`, `total`) and `yearlyCost` |
| `POST` | `/renewals` | Bearer JWT | Create a renewal (`201`) |
| `GET` | `/renewals/:id` | Bearer JWT | Get a single renewal (`404` if missing or owned by another user) |
| `PUT` | `/renewals/:id` | Bearer JWT | Update a renewal (ignores `user` field) |
| `DELETE` | `/renewals/:id` | Bearer JWT | Delete a renewal (`204`) |
| `PATCH` | `/renewals/:id/renew` | Bearer JWT | Advance `expiryDate` by one month/year; returns `400` for `one-time` |

*(Note: `/summary` is registered before `/:id` so Express does not treat `"summary"` as an ID. Expiry dates are returned and accepted as `YYYY-MM-DD` date-only UTC values.)*

## Screenshots

### Login
![Login screen](docs/screenshots/login.png)

### Dashboard
![Dashboard with urgency queue, filters, runway indicators, and status badges](docs/screenshots/dashboard.png)

### Add / Edit Renewal
![Add renewal form with live alert telemetry preview](docs/screenshots/renewal-form.png)

### Mobile View (Dark Mode)
![Mobile responsive dashboard in dark mode](docs/screenshots/mobile.png)

## Known Limitations & Design Trade-offs

- **Token stored in `localStorage`:** Keeps setup simple for this assessment, but `localStorage` is readable by JavaScript (more exposed to XSS than `HttpOnly` cookies).
- **No refresh tokens:** JWTs expire after 7 days; when expired, a `401` response logs the user out and redirects to Login.
- **No email reminders or notifications:** Statuses are visible in the dashboard only.
- **Single-user ownership:** Each renewal belongs to a single user account; there is no shared team workspace or role-based access yet.
- **Renewing expired items:** `PATCH /api/renewals/:id/renew` advances from the stored `expiryDate` rather than today's date, preserving the original billing schedule.
- **Date-only UTC comparisons:** Renewal statuses are evaluated against UTC midnight so results are consistent regardless of server or browser timezone.
- **Test DB binary download:** During initial setup on Windows, `mongodb-memory-server`'s silent `postinstall` script hung while downloading the binary; installing with `--ignore-scripts` and reusing the local `mongod.exe` resolved it cleanly.
- **No automated frontend component tests:** Testing is currently automated on the backend (`Jest` + `Supertest`) with a manual UI checklist for the frontend.

## AI Development Experience (Code0)

> **Note:** I installed the **CodeZero (`frigga.code0`)** VS Code extension (`v2.3.9+57`, `f6960fe`), but was unable to sign in to complete tasks with it due to a local extension sign-in error: `CodeZero sign-in failed: fetch failed`. **No Code0 tasks are claimed below.**
>
> **Observed logs & checks (25 Dec 2026):**
> - DevTools / VS Code notification: `CodeZero sign-in failed: fetch failed`
> - Output → CodeZero: `update: check skipped — fetch failed` and `auth: checking (accounts=https://ai.frigga.cloud identity=https://auth.frigga.cloud/api/v1/identity)` → `auth: signedOut`
> - Verified `https://ai.frigga.cloud` (`HTTP 200`) and `https://auth.frigga.cloud/api/v1/identity` (`HTTP 404` on bare GET) were both reachable via `curl` and standalone Node `fetch()`, with no proxy/TLS environment variables set.
> - Tested setting `"http.proxySupport": "off"` and `"http.fetchAdditionalSupport": false` in VS Code and restarting; the same `fetch failed` error persisted.
> - Ready to share the full Output log on request, and to complete Code0 tasks if sign-in is resolved.

![CodeZero sign-in failed: fetch failed in VS Code](docs/screenshots/codezero-error.png)

| Task | How Code0 helped | What I verified | Outcome |
| --- | --- | --- | --- |
| *Blocked: unable to sign in to CodeZero (`fetch failed`)* | — | Verified endpoints reachable outside VS Code and captured Output/DevTools logs | Pending sign-in resolution |

*Note: Antigravity was also used during development. All code, API behavior, and tests were reviewed and run locally (29/29 backend tests passing, Vite production build passing, and MongoDB Atlas seeded and verified).*
