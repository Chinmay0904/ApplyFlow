# ApplyFlow — Testing Report

All results below are from actual executions on **December 20, 2026**.

**Environment**

| Item | Value |
|---|---|
| OS | Windows (Git Bash terminal) |
| Node.js | v24.14.1 |
| npm | 11.12.1 |
| Database | Local MongoDB service at `127.0.0.1:27017` |
| Test database | `applyflow_test` (separate from the development database `applyflow`) |
| Browser used for manual E2E | Chromium (preview browser), desktop 1280–1440 px and mobile 390 × 844 |

---

## 1. Automated test runs

### Commands executed

```bash
npm run test:server
npm run test:client
npm run lint
npm run build
```

### Results

| Check | Command | Result |
|---|---|---|
| Backend tests (Vitest + Supertest) | `npm run test:server` | **4 files passed, 29 tests passed, 0 failed** |
| Frontend tests (Vitest + React Testing Library) | `npm run test:client` | **6 files passed, 22 tests passed, 0 failed** |
| ESLint (server + client) | `npm run lint` | **exit 0, no errors, no warnings** |
| Production build | `npm run build` | **exit 0**, `client/dist` built (JS ~686 kB, CSS ~23 kB; Vite warns the JS chunk is over 500 kB because of Recharts) |

### Backend test files (29 tests)

| File | Tests | What is verified |
|---|---|---|
| `server/tests/auth.test.js` | 9 | Register sets HTTP-only cookie, hashes password with bcrypt (verified with `bcrypt.compare`), returns no password; email normalized to lowercase; invalid registration rejected (short name, bad email, short password, mismatched confirm password, missing fields); duplicate email rejected case-insensitively (409); login + `GET /api/auth/me`; invalid password / unknown email return the same 401 message; logout clears cookie and `/me` returns 401; unauthenticated access blocked on `/api/auth/me`, `/api/applications`, `/api/dashboard/summary`, `POST /api/applications`; tampered token rejected |
| `server/tests/applications.test.js` | 12 | Create persisted in MongoDB for the session user with default status and no `user`/`__v` in the response; validation of required fields, status / job type / work mode enums, impossible dates (`2024-02-31`), invalid follow-up dates, invalid URLs (`javascript:` and plain text) and valid URLs; invalid id → 400, missing id → 404 on GET/PATCH/DELETE; read single application with full details; update status, follow-up date and notes, clear follow-up with `null`, reject invalid status, empty body and empty company name; delete; ownership isolation (second user list empty, GET/PATCH/DELETE on first user's id → 404, `user` field in POST body ignored); search by company and role (case-insensitive, regex characters escaped); filter by status and job type; invalid filter → 400; sort newest / oldest / upcoming follow-up (no-date items last); pagination metadata and out-of-range page; limit > 100 rejected; follow-up filters overdue / today / upcoming with closed applications excluded |
| `server/tests/dashboard.test.js` | 4 | Empty summary for a new user (all 7 statuses with 0, empty lists); real counts by status, activity grouped by application date, recent applications limited to 5 newest first, overdue / due today / upcoming lists excluding closed applications; summary updates after create, update and delete; another user's applications never appear |
| `server/tests/health.test.js` | 4 | `GET /api/health` reports API ok and database connected; unknown `/api/*` returns JSON 404; starting the server with an unreachable MongoDB URI fails fast with exit code 1 and `Failed to start ApplyFlow server`; starting with missing environment variables fails with `Invalid environment configuration` |

### Frontend test files (22 tests)

| File | Tests | What is verified |
|---|---|---|
| `client/src/pages/__tests__/Login.test.jsx` | 4 | Empty submit shows validation errors and does not call the API; invalid email shows an error; valid login sends trimmed email, calls the API and navigates to the dashboard; backend error message is displayed |
| `client/src/pages/__tests__/Register.test.jsx` | 3 | Required fields, short password and mismatched passwords are validated without calling the API; valid registration sends all four fields and redirects; duplicate email error from the backend is displayed |
| `client/src/components/applications/__tests__/ApplicationForm.test.jsx` | 4 | Required errors for empty submission (company, role, date); invalid source URL message; date validator rejects impossible dates (`2026-13-45`, `2026-02-30`); valid submission sends the expected payload; button shows "Saving..." while submitting and backend field errors are shown |
| `client/src/components/common/__tests__/CommonComponents.test.jsx` | 4 | StatusBadge renders label and status class; EmptyState shows title, message and action; ErrorState shows message and calls `onRetry`; Notice shows role and closes |
| `client/src/routes/ProtectedRoute.test.jsx` | 4 | Session loader while initializing; unauthenticated user redirected to login; authenticated user sees protected content; logged-in user sent away from login |
| `client/src/pages/__tests__/Applications.test.jsx` | 3 | Empty state with "Add your first application" link; rows render company, status badge, result summary and view link; API error shows error state and the retry button reloads the list |

### Test development notes

During test development these issues were fixed:

- The test environment sets the test database URI and `PORT` before `env.js` loads, so tests never touch the development database.
- A cookie-aware Supertest agent helper was added because plain `request(app)` does not keep cookies between requests.
- Some test expectations were corrected (status counts and activity dates in the dashboard seed data, ambiguous text queries matching both a filter `<option>` and a badge). No application code was weakened to make tests pass.

---

## 2. Required security scenarios

| # | Scenario | Verification | Actual result |
|---|---|---|---|
| 1 | Invalid registration | `auth.test.js` → "rejects invalid registration data"; also UI validation tests | Pass — 400 with message |
| 2 | Duplicate email | `auth.test.js` → "rejects duplicate emails (case-insensitive)" | Pass — 409 |
| 3 | Invalid login | `auth.test.js` → "rejects invalid login credentials with a generic message" | Pass — 401 `Invalid email or password` |
| 4 | Unauthenticated API access | `auth.test.js` → "blocks unauthenticated access to protected endpoints"; manual `curl /api/applications` | Pass — 401 |
| 5 | Invalid application ID | `applications.test.js` → "rejects invalid IDs and missing applications" | Pass — 400 `Invalid application ID` |
| 6 | Missing application | `applications.test.js` → same test | Pass — 404 `Application not found` |
| 7 | Another user's application access | `applications.test.js` isolation test; `dashboard.test.js` isolation test; manual curl as second user | Pass — 404 on GET/PATCH/DELETE; list empty; summary 0 |
| 8 | Invalid application status | `applications.test.js` create and update validation | Pass — 400 with allowed values list |
| 9 | Missing required fields | `applications.test.js` and `auth.test.js` | Pass — 400 |
| 10 | Invalid dates | `applications.test.js` (`not-a-date`, `2024-02-31`, `2026-13-45`); UI validator test | Pass — 400 / client error |
| 11 | Invalid URLs | `applications.test.js` (`javascript:alert(1)`, `not a url`); UI validator test | Pass — 400 / client error |
| 12 | MongoDB connection failure | `health.test.js` → "fails fast with a clear error when the MongoDB connection fails" (spawns `node src/server.js` with `mongodb://127.0.0.1:1/...`) | Pass — exit code 1, clear error message |

### Additional security and production checks (live, with curl)

| Check | Evidence | Actual result |
|---|---|---|
| Authentication rate limiting | 22 login attempts against the production-mode server after 1 earlier login | Requests 1–19 → 401; request 20 and later → **429** `Too many login or registration attempts. Please try again later.` |
| Production cookie flags | `POST /api/auth/login` response headers in production mode | `Set-Cookie: token=...; Max-Age=604800; Path=/; HttpOnly; Secure; SameSite=Lax` |
| Secrets not returned | Register / login / me responses; tests | No `password` field in any response; `server/.env` is gitignored |
| CORS allow-list | Register attempt from origin `http://127.0.0.1:5173` before the fix | 403 `Origin not allowed by CORS` → fixed (see bugs below) |

### Production mode verification

`npm run build`, then `PORT=5050 NODE_ENV=production node src/server.js`:

| Request | Result |
|---|---|
| `GET /` | 200 `text/html` — built React app (`<title>ApplyFlow - Application Tracker</title>`) |
| `GET /dashboard` | 200 `text/html` — SPA fallback returns `index.html` |
| `GET /api/health` | 200 JSON with `"environment": "production"`, `"database": "connected"` |
| `GET /api/unknown` | 404 JSON `Route not found: GET /api/unknown` |

---

## 3. Manual end-to-end workflow

Performed in a real Chromium browser against the running Vite frontend (proxying to the Express
API) and MongoDB. Demo accounts created during verification: `chinmay.demo@example.com` and
`second.user@example.com`.

| # | Step | Observation |
|---|---|---|
| 1 | Register a user | Register form submitted → account created, redirected to `/dashboard`, HTTP-only cookie set. (First attempt exposed the CORS bug below; after fix it worked.) |
| 2 | Log in | After logging out, logged in with the same email/password → redirected to `/dashboard` |
| 3 | Open dashboard | New account: all cards 0, charts show empty message, "No applications yet" empty state |
| 4 | Add an internship application | Added `Frigga Cloud Labs` — `Software Developer Intern`, Internship, Remote, Pune, 25,000/month, source URL, description and notes → redirected to details page with success notice `Application created successfully` |
| 5 | View the application | Details page showed all fields, "Applied" badge, application date, added/updated dates, source link, description and notes |
| 6 | Edit the application | Edit form loaded existing values; changed status to **Assessment** and set follow-up date to `2026-12-24`; saved → details page with `Application updated successfully` |
| 7 | Change status to Assessment | Badge on details page and in the list shows `Assessment` |
| 8 | Add a follow-up date | Saved follow-up shown as `Dec 24, 2026 (Upcoming)` |
| 9 | Verify the follow-up section | Follow-ups page showed `Frigga Cloud Labs` under **Upcoming follow-ups**. After adding more records (through the real API as the same user): `Acme Corp` (Dec 18) under **Overdue**, `Zeta Systems` (Dec 20) under **Due today**, and a `Rejected` record with an old follow-up date was correctly excluded |
| 10 | Search applications | Typed `frigga` in search → `Showing 1–1 of 1 applications`, only Frigga Cloud Labs listed; clearing the search restored all rows |
| 11 | Filter applications | Status filter = `Interview` → only `Zeta Systems` shown, `Clear filters` button appeared; clearing restored all 4 rows |
| 12 | Delete an application | Clicked delete on `Orbit Labs` → confirmation dialog → confirmed → notice `Application deleted successfully`; list showed 4 applications |
| 13 | Verify dashboard updates | Dashboard showed Total **4**, Applied **1**, Assessments **1**, Interviews **1**, Offers **1**, Rejected **0**; 4 recent applications; follow-up panel Overdue 1 / Due today 1 / Upcoming 1; both charts rendered with data |
| 14 | Log out | Clicked Logout → redirected to `/login`; `/api/auth/me` afterwards returned 401 |
| 15 | Access protected route while logged out | Navigated to `/dashboard` → redirected to `/login` |
| 16 | Register a second user | Registered `second.user@example.com` via the UI → redirected to dashboard showing 0 applications and empty states |
| 17 | Verify user isolation | Second user's list was empty; `GET`, `PATCH` and `DELETE` on the first user's application id returned **404**; first user's record was unchanged; unauthenticated request returned **401** |

### Responsive checks

| Page | Viewport | Result |
|---|---|---|
| Dashboard | 390 × 844 | No horizontal overflow after fix (`scrollWidth` 375 ≤ viewport 390); sidebar hidden behind menu button; 2-column stat cards |
| My Applications | 390 × 844 | Fits width; filters stack vertically; rows become single-column cards |
| Follow-ups | 390 × 844 | Fits width; 3 sections readable |
| Application Details | 390 × 844 | Fits width |

---

## 4. Bugs found and fixed during integration and testing

1. **CORS blocked the Vite dev origin `http://127.0.0.1:5173`**
   - Found in: manual browser test of registration (UI showed `Origin not allowed by CORS`).
   - Cause: the ignore list allowed only `http://localhost:5173`; the Vite proxy forwards the
     browser's `Origin` header, which was `http://127.0.0.1:5173`.
   - Fix: default `CLIENT_ORIGIN` and `server/.env.example` now include both
     `http://localhost:5173` and `http://127.0.0.1:5173`; server restarted; registration succeeded.
2. **Dashboard overflowed horizontally on mobile (390 px)**
   - Found in: responsive check (`document.documentElement.scrollWidth` = 474 > 390).
   - Cause: the responsive media query used `grid-template-columns: 1fr` for the dashboard grids,
     whose implicit minimum width follows the content of the recent-applications rows.
   - Fix: `grid-template-columns: minmax(0, 1fr)` and `min-width: 0` on the grid children.
     Re-measured: dashboard 375, applications 375, follow-ups 375, details 375 (scrollbar-adjusted).
3. **Dashboard chart and layout polish**
   - Status chart x-axis labels ("Assessment", "Interview") overlapped; ticks are now rotated.
   - At 1280 px the six stat cards wrapped as 5 + 1; the grid is now 3 × 2 below 1400 px and
     6 × 1 from 1400 px.
   - Charts now honor `prefers-reduced-motion` (animations off when reduced motion is requested).

These were ordinary development bugs found and fixed before delivery. No known open bugs remain
in the tested workflows.

---

## 5. Not covered / limitations of this testing

- No automated browser E2E framework (Playwright/Cypress); browser verification was manual,
  supported by temporary headless Chrome screenshot runs that also logged page errors (none
  occurred except the expected 401 from `/api/auth/me` when logged out).
- All executed tests used a local MongoDB instance; the Atlas connection-string path is
  configured but was not exercised against a live Atlas cluster.
- Rate limiting was verified live in production mode; it is intentionally skipped in
  `NODE_ENV=test`. Multi-process rate limiting (shared store) is not implemented.
