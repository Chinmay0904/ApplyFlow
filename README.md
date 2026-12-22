# ApplyFlow

**Internship and Job Application Tracker** built with the MERN stack (MongoDB, Express, React, Node.js).

ApplyFlow helps students and job seekers manage the full job application process in one place:
company details, job roles, statuses, assessments, interviews, offers, follow-up dates and notes.

> Technical assessment project for the Software Developer Intern position at Frigga Cloud Labs.

---

## 1. Project Overview

Applying to many internships and jobs quickly becomes messy: applications are spread across
portals, emails and spreadsheets, and follow-ups are easy to miss. ApplyFlow gives each user a
private workspace with:

- A single place to store every application and its full history.
- A live dashboard with real statistics calculated from MongoDB records.
- A follow-up page that splits follow-ups into overdue, due today and upcoming.
- Search, filters, sorting and pagination to find any application fast.
- Secure authentication using JWT in an HTTP-only cookie.

Every dashboard number, chart and list comes from real database records. There is no mock data
and no hardcoded statistics.

## 2. Problem Statement

Students and job seekers apply to multiple internships and jobs but struggle to track company
details, application statuses, interviews, assessments, deadlines and follow-ups. ApplyFlow
solves this by providing one centralized platform to manage the entire job application process.

## 3. Features

**Authentication**
- Register with name, email, password and confirm password.
- Login and logout, plus **Sign out everywhere** in the sidebar to end the session on every device.
- Current user endpoint (`GET /api/auth/me`).
- Password hashing with bcrypt, JWT in an HTTP-only cookie, protected routes on frontend and backend.
- Sessions can be revoked: every JWT carries a token version that is checked on each request.
- Validation feedback for every form (client side and server side).

**Application management (full CRUD)**
- Add an application: company, role, job type, location, work mode, description, source URL,
  salary/stipend, application date, status, follow-up date, follow-up time and personal notes.
- View a list of applications and a full details page.
- Edit any field, change status, change or clear the follow-up date or time, update notes.
- Delete with a confirmation dialog.
- Download an `.ics` calendar file for an application's follow-up (a one-hour event when a time
  is set, otherwise an all-day event) and add it to any calendar app.
- Export all applications as a CSV file and import applications from CSV. Valid rows are saved and
  invalid rows are reported by spreadsheet row number.
- Search by company or role (case-insensitive).
- Filter by status and job type.
- Sort newest first, oldest first, or by upcoming follow-up.
- Pagination (10 applications per page by default, with 10/20/50 rows per page options).

**Dashboard**
- Summary cards: Total, Wishlist, Applied, Assessments, Interviews, Offers, Rejected, Withdrawn.
- Status distribution bar chart (Recharts).
- Application activity area chart by application date.
- Recent applications list.
- Follow-up panel: overdue, due today and upcoming.

**Follow-up tracking**
- Dedicated page with overdue, due today and upcoming sections.
- Shows company, job role, follow-up date (with optional time) and current status.
- Follow-up dates use the user's profile timezone, falling back to the browser timezone, where applicable.
- Optional 24-hour follow-up time (for example an interview at 14:30).
- Closed applications (Rejected, Withdrawn) are excluded from follow-up lists.

**Workspace tabs**
- Pipeline Board, Analytics, Calendar, Companies, and Resumes & Links are available from the sidebar.
- Resume versions and quick links persist in MongoDB through owner-scoped resource APIs.
- Application details include a persisted activity timeline for creation and edits.
- Password reset uses a one-use 30-minute token and SMTP when configured.

**Security**
- Helmet security headers, CORS with credentials allow-list.
- Authentication rate limiting (HTTP 429 after repeated attempts). Counters are stored in
  MongoDB, so limits are shared by all server processes and survive restarts.
- Session revocation: "Sign out everywhere" increments a token version on the user, so every older
  token stops working immediately.
- Zod request validation for every endpoint.
- Ownership checks on every application query, including CSV export, CSV import and calendar
  downloads (a user can never read or change another user's records).
- Central error handling without stack traces in production.
- Secure cookie flags in production (`HttpOnly`, `Secure`, `SameSite=Lax`).

**UX**
- Modern light SaaS design: soft blue-tinted background, white glass cards, gradient blue-violet
  accents, rounded status badges and a clear visual hierarchy. Light theme only (no dark mode).
- Inter font with a system-font fallback.
- Responsive layout for desktop, tablet and mobile.
- Loading, error, empty and success states on every important screen.

## 4. Technologies Used

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 6, React Router DOM 6, Axios, CSS3, Context API, Recharts |
| Backend | Node.js, Express 4, REST API, Mongoose 8, JWT (`jsonwebtoken`), bcrypt, Zod |
| Database | MongoDB (local or MongoDB Atlas) |
| Security | Helmet, CORS, express-rate-limit, cookie-parser |
| Testing | Vitest, Supertest, React Testing Library, jsdom, user-event |
| Tooling | ESLint 9 (flat config), npm workspaces, Git |

All code uses JavaScript ES Modules consistently.

## 5. Application Architecture

```
ApplyFlow/
├── client/                  React frontend (Vite)
│   ├── public/              favicon.svg
│   ├── dist/                production build output (gitignored; created by npm run build)
│   ├── .env.example         optional VITE_API_URL placeholder
│   └── src/
│       ├── api/             Axios instance + API modules (auth, applications, dashboard, resources)
│       ├── components/
│       │   ├── layout/      Sidebar, Topbar, Layout, AuthLayout
│       │   ├── common/      Buttons/states: LoadingState, ErrorState, EmptyState, StatusBadge,
│       │   │                Pagination, ConfirmDialog, Notice, FollowUpItem, Icons
│       │   ├── dashboard/   StatCard, StatusChart, ActivityChart, FollowUpPanel
│       │   └── applications/ ApplicationForm, ApplicationFilters, ApplicationRow
│       ├── context/         AuthContext (user session state)
│       ├── hooks/           useDebouncedValue
│       ├── pages/           Login, Register, ForgotPassword, ResetPassword, Dashboard,
│       │                    Applications, AddApplication, EditApplication, ApplicationDetails,
│       │                    FollowUps, PipelineBoard, Analytics, Calendar, Companies, Resources,
│       │                    Profile, NotFound
│       ├── routes/          ProtectedRoute
│       ├── utils/           constants.js, dateUtils.js, validation.js, download.js, timezones.js,
│       │                    salary.js, monogram.js, passwordStrength.js
│       └── styles/          global.css
├── server/                  Express backend
│   ├── src/
│   │   ├── config/          env.js (env validation), db.js, testEnv.js
│   │   ├── controllers/     authController, applicationController, dashboardController, resourceController
│   │   ├── middleware/      authMiddleware, validate, rateLimiter, mongoRateLimitStore, errorMiddleware, notFoundMiddleware
│   │   ├── models/          User, Application, Resource
│   │   ├── routes/          authRoutes, applicationRoutes, dashboardRoutes, resourceRoutes
│   │   ├── services/        authService, applicationService, dashboardService, resourceService
│   │   ├── validators/      authValidators, applicationValidators, resourceValidators
│   │   ├── utils/           asyncHandler, AppError, dateUtils, constants, csv, ics
│   │   ├── app.js           Express app (middleware + routes)
│   │   └── server.js        Startup, DB connection, graceful shutdown
│   ├── tests/               Vitest + Supertest backend tests (10 files) + helpers/setup
│   ├── .env                 local secrets (gitignored)
│   └── .env.example         placeholder values only
├── e2e/                     Playwright end-to-end tests + database teardown
├── playwright.config.js     E2E config: own API (5001), Vite (5174), database applyflow_e2e
├── docs/                    ARCHITECTURE, API_DOCUMENTATION, TESTING, CODE0_USAGE, screenshots/
├── package.json             Root scripts + npm workspaces
├── package-lock.json        Locked dependency versions
└── .gitignore
```

**Request flow**

```
Browser (React) --Axios (/api, cookies)--> Vite proxy (dev) or Express (prod)
      --> Express routes --> authMiddleware --> validate (Zod) --> controller
      --> service (Mongoose queries scoped to req.user._id) --> MongoDB
      --> JSON response { success, message, data } --> React state --> UI
```

More details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## 6. Database Structure

**`users` collection** (`User` model)

| Field | Type | Notes |
|---|---|---|
| `name` | String | required, 2–100 chars, trimmed |
| `email` | String | required, unique, lowercase, validated format |
| `password` | String | required, bcrypt hash, `select: false` (never returned) |
| `tokenVersion` | Number | internal, default 0; incremented by "Sign out everywhere" to revoke old JWTs |
| `createdAt`, `updatedAt` | Date | timestamps |

**`applications` collection** (`Application` model)

| Field | Type | Notes |
|---|---|---|
| `user` | ObjectId | ref `User`, required, indexed; always set from the JWT session |
| `companyName` | String | required, max 120 |
| `jobRole` | String | required, max 120 |
| `jobType` | String | enum: Internship, Full-Time, Part-Time |
| `location` | String | optional, max 120 |
| `workMode` | String | enum: Remote, Hybrid, On-site |
| `jobDescription` | String | optional, max 5000 |
| `sourceUrl` | String | optional, must be valid http(s) URL |
| `salary` | String | optional, max 100 |
| `salaryCurrency` | String | optional: `INR`, `USD`, `EUR`, `GBP` (empty string when not set) |
| `salaryPeriod` | String | optional: `per month`, `per year`, `LPA` (empty string when not set) |
| `applicationDate` | Date | required, stored as UTC midnight of the date |
| `status` | String | enum: Wishlist, Applied, Assessment, Interview, Offer, Rejected, Withdrawn (default Applied) |
| `followUpDate` | Date | optional (null when not set), stored as UTC midnight |
| `followUpTime` | String | optional `HH:mm` (24-hour, for example `14:30`), null when not set |
| `notes` | String | optional, max 5000 |
| `activityLog` | Array | defaults to `[]`; creation/status/follow-up/notes/details events |
| `createdAt`, `updatedAt` | Date | timestamps |

**Indexes:** `{ user, createdAt }`, `{ user, status }`, `{ user, followUpDate }`, `{ user, applicationDate }`.

**`resources` collection** (`Resource` model)

| Field | Type | Notes |
|---|---|---|
| `user` | ObjectId | ref `User`, required, indexed; always set from the JWT session |
| `kind` | String | required: `resume` or `link` |
| `label` | String | required, max 80 chars, trimmed |
| `url` | String | required, valid `http(s)` URL, max 500 chars |
| `tag` | String | optional (target role for resumes, or link type such as GitHub/Portfolio), max 60 chars |
| `createdAt`, `updatedAt` | Date | timestamps |

**Index:** `{ user, kind, createdAt }`.

**`ratelimitcounters` collection** (managed by `MongoRateLimitStore`): one document per IP and
limiter prefix (`count`, `expiresAt`), with a TTL index on `expiresAt` so expired counters are
removed automatically.

## 7. API Overview

Base URL: `/api`. All responses use `{ "success": boolean, "message": string, "data": ... }`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | No | API + database status |
| POST | `/api/auth/register` | No | Create account, set JWT cookie |
| POST | `/api/auth/login` | No | Log in, set JWT cookie |
| POST | `/api/auth/logout` | No | Clear JWT cookie |
| POST | `/api/auth/logout-all` | Yes | Revoke all existing tokens (sign out everywhere) and clear the cookie |
| GET | `/api/auth/me` | Yes | Current user |
| PATCH | `/api/auth/profile` | Yes | Update name, currency, timezone or avatar colour |
| POST | `/api/auth/change-password` | Yes | Change password, or set a first password for a legacy passwordless account |
| DELETE | `/api/auth/account` | Yes | Delete the account and all of its applications and saved resources |
| POST | `/api/auth/forgot-password` | No | Request a single-use password reset email (generic response) |
| POST | `/api/auth/reset-password` | No | Consume a reset token, set a new password and revoke old sessions |
| GET | `/api/applications` | Yes | List with search, filters, sort, pagination, timezone-aware follow-up filter (`tz`) |
| POST | `/api/applications` | Yes | Create application |
| GET | `/api/applications/:id` | Yes | Get one application (owner only) |
| PATCH | `/api/applications/:id` | Yes | Update application (owner only) |
| DELETE | `/api/applications/:id` | Yes | Delete application (owner only) |
| GET | `/api/applications/export` | Yes | Download all own applications as CSV |
| POST | `/api/applications/import` | Yes | Import applications from CSV text (max 1000 rows) |
| GET | `/api/applications/:id/calendar` | Yes | Download an `.ics` calendar file for the follow-up (owner only; optional `tz`) |
| GET | `/api/dashboard/summary` | Yes | Aggregated dashboard stats and lists (optional `tz`) |
| GET | `/api/dashboard/follow-up-count` | Yes | Count of overdue and due-today follow-ups for the sidebar badge (optional `tz`) |
| GET | `/api/resources` | Yes | List saved resume versions and quick links (owner only) |
| POST | `/api/resources` | Yes | Save a resume version (`kind: "resume"`) or quick link (`kind: "link"`) |
| PATCH | `/api/resources/:id` | Yes | Update a saved resource (owner only) |
| DELETE | `/api/resources/:id` | Yes | Delete a saved resource (owner only) |

Full request/response documentation: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

## 8. Screenshots

Screenshots were captured from the running application, using example applications that were
created through the real API for the screenshot run in a temporary database. That database was
deleted afterwards. No mock screenshots.

The project ships with **no seed data and no demo accounts**. The database starts empty. After
you register and log in, the application list, follow-ups, dashboard cards and charts show only
the applications that you add yourself. The current screenshots show the light visual theme,
including the follow-up time, the calendar button and the CSV buttons.

| Login | Register |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Register](docs/screenshots/register.png) |

### Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### My Applications

![Applications](docs/screenshots/applications.png)

### Add / Edit Application form

![Application form](docs/screenshots/application-form.png)

### Application Details

![Application details](docs/screenshots/application-details.png)

### Follow-ups

![Follow-ups](docs/screenshots/follow-ups.png)

### Profile & Settings

![Profile](docs/screenshots/profile.png)

## 9. Installation Instructions

**Prerequisites**
- Node.js 20 or newer (tested on Node 24.14.1) and npm.
- MongoDB running locally (`mongodb://127.0.0.1:27017`) **or** a MongoDB Atlas cluster.

**Steps**

```bash
# 1. Clone or open the project folder
cd ApplyFlow

# 2. Install all dependencies (workspaces: server + client)
npm install
```

Then create the backend environment file:

```bash
# macOS / Linux / Git Bash
cp server/.env.example server/.env

# Windows PowerShell
Copy-Item server/.env.example server/.env
```

Edit `server/.env` and fill in the values (see the next section).

## 10. Environment Configuration

`server/.env` (never commit this file — it is in `.gitignore`):

| Variable | Required | Example | Description |
|---|---|---|---|
| `PORT` | No (default 5000) | `5000` | Express server port |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/applyflow` or `mongodb+srv://user:pass@cluster.mongodb.net/applyflow` | MongoDB or Atlas connection string |
| `JWT_SECRET` | Yes | 48+ random characters | Signing secret for JWT cookies (min 16 chars) |
| `NODE_ENV` | No (default `development`) | `development` / `production` | Enables secure cookies and disables stack traces in production |
| `CLIENT_ORIGIN` | No (default dev origins) | `https://applyflow.example.com` | Comma-separated allowed browser origins; set the deployed site origin in production |
| `CLIENT_URL` | No (default `http://localhost:5173`) | `https://applyflow.example.com` | Public base URL used in password reset links |
| `SMTP_HOST` | No | `smtp.example.com` | SMTP host; leave blank to log reset links in development |
| `SMTP_PORT` | No (default `587`) | `587` | SMTP port (465 uses TLS) |
| `SMTP_USER` | No | `no-reply@example.com` | SMTP username |
| `SMTP_PASS` | No | — | SMTP password or app password |
| `EMAIL_FROM` | No | `ApplyFlow <no-reply@example.com>` | Sender address for reset mail |
| `JWT_EXPIRES_IN` | No (default `7d`) | `7d` | Token lifetime |
| `COOKIE_NAME` | No (default `token`) | `token` | Name of the auth cookie |
| `MONGODB_URI_TEST` | No | `mongodb://127.0.0.1:27017/applyflow_test` | Separate test database used by the test suite |

Environment variables are validated at startup with Zod (`server/src/config/env.js`). Missing or
invalid values stop the server with a clear message.

Generate a strong secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The frontend needs no configuration for local development (Vite proxies `/api` to port 5000).
An optional `client/.env` can set `VITE_API_URL` if the API is hosted on another origin.

Authentication uses email and password (JWT in an HTTP-only cookie). Google OAuth is not
implemented: there are no Google sign-in controls or OAuth routes. The legacy provider fields are
retained for compatibility. A future OAuth implementation would need `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, and a callback such as `http://localhost:5000/api/auth/google/callback`.

## 11. Run Instructions

**Start everything (backend + frontend):**

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- Health check: http://localhost:5000/api/health

The first time you open the app, go to http://localhost:5173/register and create your own
account. The database starts empty, so your dashboard shows zeros and empty states until you
add your first real application with **Add Application**.

**Individual commands:**

```bash
npm run dev:server   # Express API with node --watch
npm run dev:client   # Vite dev server
npm run build        # Production React build -> client/dist
npm run start        # Start Express in production mode (serves client/dist)
npm run lint         # ESLint for server and client
npm run test:e2e     # Playwright end-to-end test (see Testing Instructions)
```

**Production mode (single server):**

```bash
npm run build
# then, with NODE_ENV=production and a production MONGODB_URI/JWT_SECRET in server/.env:
npm run start        # Windows (uses cross-env) OR:   npm run start -w applyflow-server
```

In production Express serves the built React app from `client/dist`, so API routes and React
client-side routing work on the same origin. Set `NODE_ENV=production` on any host
(Render, Railway, Fly.io, a VPS, etc.) and provide `MONGODB_URI`, `JWT_SECRET`, `PORT`, and the
public `CLIENT_ORIGIN` (for example `https://applyflow.example.com`). Set `CLIENT_URL` to the
same public URL if password reset emails are used, and use HTTPS so the `Secure` auth cookie works.

## 12. Testing Instructions

```bash
npm test              # backend + frontend tests
npm run test:server   # Vitest + Supertest backend tests
npm run test:client   # Vitest + React Testing Library frontend tests
npm run test:e2e      # Playwright browser end-to-end test
```

- Backend tests use an isolated database: `applyflow_test` (from `MONGODB_URI_TEST`, or the
  `MONGODB_URI` database name with `_test`), cleaned before each test and dropped afterwards.
- Authentication rate limiting is skipped only in `NODE_ENV=test`. The MongoDB rate-limit store
  itself is covered by its own tests.
- The Playwright test (`e2e/applyflow.spec.js`) starts its own API on port 5001 and its own Vite
  server on port 5174, uses the separate database `applyflow_e2e` and drops it when the run ends.
  It uses the Google Chrome installed on the machine (`channel: 'chrome'`), so no browser download
  is needed. It does not touch the development server or the `applyflow` database.

**Last actual results (December 22, 2026):**

| Check | Command | Result |
|---|---|---|
| Backend tests | `npm run test:server` | **69 passed** (10 files) |
| Frontend tests | `npm run test:client` | **46 passed** (9 files) |
| Timezone regression test (Activity 4) | `npm run test:client -- src/pages/__tests__/Applications.test.jsx` | **9 passed** in the focused test file (1 file) |
| End-to-end test | `npm run test:e2e` | **2 passed** |
| ESLint | `npm run lint` | **0 errors, 0 warnings** |
| Production build | `npm run build` | **Built successfully** |

Full test report, security scenario results, manual workflow observations and bugs found/fixed:
[docs/TESTING.md](docs/TESTING.md).

Final pre-submission verification on December 22, 2026 re-ran all five checks after the
Activity 4 fix: server 69 passed (10 files), client 46 passed (9 files), the focused timezone
regression test file passed 9 tests, E2E 2 passed, lint had 0 errors and 0 warnings, and the
production build succeeded. Exact command output and warnings are recorded in
[docs/CODE0_USAGE.md](docs/CODE0_USAGE.md).

## 13. Assessment Activities (Code0 and Antigravity)

The five mandatory assessment activities are recorded in
[docs/CODE0_USAGE.md](docs/CODE0_USAGE.md). Activities 1–2 were genuine
[Code0](https://marketplace.visualstudio.com/items?itemName=frigga.code0) activities. Activities
3–5 were completed by **Antigravity**, not Code0, because the Code0/OpenRouter free-model quota
was exhausted before the submission deadline. No Code0 prompts, responses, screenshots or evidence
were fabricated, and the report clearly labels which tool performed each activity.

| # | Activity | Status |
|---|---|---|
| 1 | Architecture Review | Completed using Code0 – Architecture Review; Antigravity source-code cross-check documented |
| 2 | Backend API Review | Completed using Code0 – Backend API Review; Antigravity source-code cross-check documented |
| 3 | React Form Validation | Completed using Antigravity – React Form Validation (not Code0) |
| 4 | Real Bug Investigation | Completed using Antigravity – Real Bug Investigation (not Code0); one bug confirmed, fixed and covered by a regression test |
| 5 | Testing and Code Review | Completed using Antigravity – Testing and Code Review (not Code0); all five project checks passed |

Exact tasks, findings, source evidence, test commands/results and limitations:
[docs/CODE0_USAGE.md](docs/CODE0_USAGE.md). The application implementation was assisted by
Antigravity. Code0 was used specifically for the two reviews documented above; it was not used to
implement the application features.

## 14. Known Limitations

- No email or push notifications for follow-ups. Follow-ups are shown inside the app, and you can
  download an `.ics` file per application to add one event to your own calendar.
- Logout clears the cookie only: an already-copied token stays valid until it expires (7 days by
  default). **Sign out everywhere** revokes all existing tokens immediately, but a login on
  another device stays valid until it expires or is revoked the same way.
- Rate limiting uses a MongoDB collection with a TTL index, so it is shared by server processes
  that use the same database and survives restarts. The limiters are skipped in the test
  environment, and multi-instance behaviour was not load-tested.
- Follow-up dates and "today" comparisons use the user's profile timezone (`user.timezone`),
  falling back to the browser timezone, where applicable. This applies to My Applications rows,
  the Follow-ups page, the dashboard follow-up panel and the sidebar badge after the Activity 4
  fix. The API uses the UTC calendar day only when a request sends no timezone. The optional
  follow-up time is a clock time in the user's own timezone; the `.ics` download converts a timed
  event to UTC when a `tz` is supplied and stays floating when no `tz` is sent.
- Follow-up row states in My Applications now use the same saved profile/browser timezone as the
  other pages. The Activity 4 fix is covered by a regression test for the Asia/Kolkata UTC
  day-boundary case.
- CSV import has no preview or duplicate detection: every import creates new applications. Limits
  are 500 KB and 1000 data rows per import.
- Search uses case-insensitive regex matching on company and role; it does not cover notes or
  descriptions, and there is no fuzzy search.
- The first page load is now small (entry chunk about 255 kB, 84.99 kB gzipped). Charts use a
  lazy chunk of about 399 kB (109.53 kB gzipped) that loads when Dashboard or Analytics opens.
- The automated browser E2E suite has two Playwright tests: the main workflow and the sidebar
  routes/refresh/overflow/mobile-drawer check. It uses the installed Google Chrome and was run
  locally, not in CI. Error paths, multi-user isolation and the new pages are covered by unit,
  API and temporary browser verification instead.
- The MongoDB Atlas connection string path is supported by configuration and Mongoose, but all
  executed tests used a local MongoDB instance.
- The Inter font is loaded from Google Fonts. Without internet access the app falls back to the
  system font (Segoe UI, system-ui or Arial depending on the device).

## 15. Future Improvements

- Email or browser notifications for overdue follow-ups.
- A subscribe URL that keeps a calendar app updated automatically when follow-ups change.
- A per-device session list with individual revoke buttons.
- CSV import preview with duplicate detection and a choice to skip or merge existing rows.
- Keyboard shortcuts and command palette for faster entry.
- Structured request logging and health metrics for production.
- Run the Playwright test in CI on every push.
- Full-text search that also covers notes and job descriptions.

## 16. GitHub Repository

The project is already hosted on GitHub at:
[https://github.com/Chinmay0904/ApplyFlow](https://github.com/Chinmay0904/ApplyFlow)

---

## Project documents

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — architecture, data flow and design decisions
- [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) — every endpoint with examples
- [docs/TESTING.md](docs/TESTING.md) — actual test results and manual verification
- [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md) — assessment activities 1–2 (Code0) and 3–5 (Antigravity), with evidence
