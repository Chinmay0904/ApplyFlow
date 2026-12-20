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
- Login and logout.
- Current user endpoint (`GET /api/auth/me`).
- Password hashing with bcrypt, JWT in an HTTP-only cookie, protected routes on frontend and backend.
- Validation feedback for every form (client side and server side).

**Application management (full CRUD)**
- Add an application: company, role, job type, location, work mode, description, source URL,
  salary/stipend, application date, status, follow-up date and personal notes.
- View a list of applications and a full details page.
- Edit any field, change status, change or clear the follow-up date, update notes.
- Delete with a confirmation dialog.
- Search by company or role (case-insensitive).
- Filter by status and job type.
- Sort newest first, oldest first, or by upcoming follow-up.
- Pagination (8 applications per page by default).

**Dashboard**
- Summary cards: Total, Applied, Assessments, Interviews, Offers, Rejected.
- Status distribution bar chart (Recharts).
- Application activity area chart by application date.
- Recent applications list.
- Follow-up panel: overdue, due today and upcoming.

**Follow-up tracking**
- Dedicated page with overdue, due today and upcoming sections.
- Shows company, job role, follow-up date and current status.
- Consistent UTC calendar-day comparisons to avoid timezone bugs.
- Closed applications (Rejected, Withdrawn) are excluded from follow-up lists.

**Security**
- Helmet security headers, CORS with credentials allow-list.
- Authentication rate limiting (HTTP 429 after repeated attempts).
- Zod request validation for every endpoint.
- Ownership checks on every application query (a user can never read or change another user's records).
- Central error handling without stack traces in production.
- Secure cookie flags in production (`HttpOnly`, `Secure`, `SameSite=Lax`).

**UX**
- Modern light SaaS design: white background, light gray surfaces, navy text, blue accent.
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
│   ├── public/
│   └── src/
│       ├── api/             Axios instance + API modules (auth, applications, dashboard)
│       ├── components/
│       │   ├── layout/      Sidebar, Topbar, Layout, AuthLayout
│       │   ├── common/      Buttons/states: LoadingState, ErrorState, EmptyState, StatusBadge,
│       │   │                Pagination, ConfirmDialog, Notice, FollowUpItem, Icons
│       │   ├── dashboard/   StatCard, StatusChart, ActivityChart, FollowUpPanel
│       │   └── applications/ ApplicationForm, ApplicationFilters, ApplicationRow
│       ├── context/         AuthContext (user session state)
│       ├── hooks/           useDebouncedValue
│       ├── pages/           Login, Register, Dashboard, Applications, AddApplication,
│       │                    EditApplication, ApplicationDetails, FollowUps, NotFound
│       ├── routes/          ProtectedRoute, PublicOnlyRoute
│       ├── utils/           constants.js, dateUtils.js, validation.js
│       └── styles/          global.css
├── server/                  Express backend
│   ├── src/
│   │   ├── config/          env.js (env validation), db.js, testEnv.js
│   │   ├── controllers/     authController, applicationController, dashboardController
│   │   ├── middleware/      authMiddleware, validate, rateLimiter, errorMiddleware, notFoundMiddleware
│   │   ├── models/          User, Application
│   │   ├── routes/          authRoutes, applicationRoutes, dashboardRoutes
│   │   ├── services/        authService, applicationService, dashboardService
│   │   ├── validators/      authValidators, applicationValidators
│   │   ├── utils/           asyncHandler, AppError, dateUtils, constants
│   │   ├── app.js           Express app (middleware + routes)
│   │   └── server.js        Startup, DB connection, graceful shutdown
│   ├── tests/               Vitest + Supertest backend tests
│   └── .env.example
├── docs/                    ARCHITECTURE, API_DOCUMENTATION, TESTING, CODE0_USAGE, screenshots/
├── package.json             Root scripts + npm workspaces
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
| `applicationDate` | Date | required, stored as UTC midnight of the date |
| `status` | String | enum: Wishlist, Applied, Assessment, Interview, Offer, Rejected, Withdrawn (default Applied) |
| `followUpDate` | Date | optional (null when not set), stored as UTC midnight |
| `notes` | String | optional, max 5000 |
| `createdAt`, `updatedAt` | Date | timestamps |

**Indexes:** `{ user, createdAt }`, `{ user, status }`, `{ user, followUpDate }`, `{ user, applicationDate }`.

## 7. API Overview

Base URL: `/api`. All responses use `{ "success": boolean, "message": string, "data": ... }`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | No | API + database status |
| POST | `/api/auth/register` | No | Create account, set JWT cookie |
| POST | `/api/auth/login` | No | Log in, set JWT cookie |
| POST | `/api/auth/logout` | No | Clear JWT cookie |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/applications` | Yes | List with search, filters, sort, pagination |
| POST | `/api/applications` | Yes | Create application |
| GET | `/api/applications/:id` | Yes | Get one application (owner only) |
| PATCH | `/api/applications/:id` | Yes | Update application (owner only) |
| DELETE | `/api/applications/:id` | Yes | Delete application (owner only) |
| GET | `/api/dashboard/summary` | Yes | Aggregated dashboard stats and lists |

Full request/response documentation: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

## 8. Screenshots

Screenshots were captured from the running application (local demo account with applications
created through the UI and the real API). No mock screenshots.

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
| `CLIENT_ORIGIN` | No | `http://localhost:5173,http://127.0.0.1:5173` | Comma separated CORS allow-list for dev |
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

## 11. Run Instructions

**Start everything (backend + frontend):**

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000
- Health check: http://localhost:5000/api/health

**Individual commands:**

```bash
npm run dev:server   # Express API with node --watch
npm run dev:client   # Vite dev server
npm run build        # Production React build -> client/dist
npm run start        # Start Express in production mode (serves client/dist)
npm run lint         # ESLint for server and client
```

**Production mode (single server):**

```bash
npm run build
# then, with NODE_ENV=production and a production MONGODB_URI/JWT_SECRET in server/.env:
npm run start        # Windows (uses cross-env) OR:   npm run start -w applyflow-server
```

In production Express serves the built React app from `client/dist`, so API routes and React
client-side routing work on the same origin. Set `NODE_ENV=production` on any host
(Render, Railway, Fly.io, a VPS, etc.) and provide `MONGODB_URI`, `JWT_SECRET`, `PORT`.

## 12. Testing Instructions

```bash
npm test              # backend + frontend tests
npm run test:server   # Vitest + Supertest backend tests
npm run test:client   # Vitest + React Testing Library frontend tests
```

- Backend tests use an isolated database: `applyflow_test` (from `MONGODB_URI_TEST`, or the
  `MONGODB_URI` database name with `_test`), cleaned before each test and dropped afterwards.
- Authentication rate limiting is skipped only in `NODE_ENV=test`.

**Last actual results (December 20, 2026):**

| Check | Command | Result |
|---|---|---|
| Backend tests | `npm run test:server` | **29 passed** (4 files) |
| Frontend tests | `npm run test:client` | **22 passed** (6 files) |
| ESLint | `npm run lint` | **0 errors, 0 warnings** |
| Production build | `npm run build` | **Built successfully** |
| Manual E2E workflow | see [docs/TESTING.md](docs/TESTING.md) | 17 steps verified in a real browser |

Full test report, security scenario results, manual workflow observations and bugs found/fixed:
[docs/TESTING.md](docs/TESTING.md).

## 13. Code0 Usage Activities

The five mandatory Code0 activities (architecture review, backend API review, React form
validation, real bug investigation, testing and code review) are **PENDING USER EXECUTION**.

These activities are performed separately by the project owner in VS Code with the
[Code0 extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0). The
development work in this repository was not done with Code0.

| # | Activity | Status |
|---|---|---|
| 1 | Architecture Review | PENDING USER EXECUTION |
| 2 | Backend API Review | PENDING USER EXECUTION |
| 3 | React Form Validation | PENDING USER EXECUTION |
| 4 | Real Bug Investigation | PENDING USER EXECUTION |
| 5 | Testing and Code Review | PENDING USER EXECUTION |

Exact prompts, documentation template and verification checklists: [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md).
Update this table and the Code0 report with the real outputs after each activity.

## 14. Known Limitations

- No email or push notifications for follow-ups; follow-ups are shown only inside the app.
- Tokens are stateless JWTs in cookies: logout clears the cookie, but an already-copied token
  stays valid until it expires (7 days by default).
- Rate limiting is in-memory per server process; multiple production instances would need a
  shared store (for example Redis).
- Follow-up "today" comparisons use the UTC calendar day, so users far from UTC may see a
  follow-up change state up to a few hours before or after their local midnight.
- Dates are date-only: times of day for interviews are written in the notes field.
- The production JavaScript bundle is large (~686 kB minified / ~202 kB gzipped) because of
  Recharts; code splitting would reduce the initial load.
- Search uses case-insensitive regex matching on company and role; it does not cover notes or
  descriptions, and there is no fuzzy search.
- No automated browser E2E test suite; end-to-end verification was done manually and with the
  test suites listed in docs/TESTING.md.
- The MongoDB Atlas connection string path is supported by configuration and Mongoose, but all
  executed tests used a local MongoDB instance.

## 15. Future Improvements

- Email or browser notifications for overdue follow-ups.
- Refresh tokens and server-side session revocation.
- Interview schedule with date **and** time and calendar export (.ics).
- Saved filter views and CSV export/import of applications.
- Keyboard shortcuts and command palette for faster entry.
- Code-split routes and lazy-load charts to shrink the bundle.
- Shared rate-limit store and structured request logging for production.
- Playwright/Cypress end-to-end tests for the full user journey.

## 16. Publishing to GitHub

These commands initialize Git, commit the project and push to a new public repository.
They were **not executed** by the coding agent — run them yourself when ready.

```bash
# 1. Initialize Git in the ApplyFlow folder
git init

# 2. Check what will be committed (server/.env and node_modules must NOT appear)
git status --short

# 3. Stage all files
git add .

# 4. Commit
git commit -m "feat: build ApplyFlow MERN application tracker with auth, CRUD, dashboard and tests"

# 5. Create a public repository on GitHub (GitHub CLI), or create it in the browser
gh repo create ApplyFlow --public --source=. --remote=origin --push
# Without GitHub CLI:
#   create an empty PUBLIC repository named ApplyFlow on github.com,
#   then run the two commands below with your username:
# git branch -M main
# git remote add origin https://github.com/<your-username>/ApplyFlow.git
# git push -u origin main
```

Only `server/.env.example` and `client/.env.example` are committed; real secrets stay local.
Keep `docs/CODE0_USAGE.md` pending until you complete the Code0 activities, then add the real
results and update the README summary.

---

## Project documents

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — architecture, data flow and design decisions
- [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) — every endpoint with examples
- [docs/TESTING.md](docs/TESTING.md) — actual test results and manual verification
- [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md) — Code0 activity template (pending user execution)
