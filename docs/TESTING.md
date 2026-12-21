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
| E2E test database | `applyflow_e2e` (created for the Playwright run and dropped afterwards) |
| Browser used for manual E2E | Chromium (preview browser), desktop 1280–1440 px and mobile 390 × 844 |
| Browser used for automated E2E | Google Chrome 159 (Playwright 1.66.1, `channel: 'chrome'`, headless) |

---

## 1. Automated test runs

### Commands executed

```bash
npm run test:server
npm run test:client
npm run test:e2e
npm run lint
npm run build
```

### Results (latest run after the Phase 3 UI upgrades, December 21, 2026)

| Check | Command | Result |
|---|---|---|
| Backend tests (Vitest + Supertest) | `npm run test:server` | **10 files passed, 71 tests passed, 0 failed** |
| Frontend tests (Vitest + React Testing Library) | `npm run test:client` | **7 files passed, 34 tests passed, 0 failed** |
| End-to-end test (Playwright) | `npm run test:e2e` | **1 passed** (4.5 s test, 12.2 s including server start) |
| ESLint (server + client) | `npm run lint` | **exit 0, no errors, no warnings** |
| Production build | `npm run build` | **exit 0**, `client/dist` built. Entry JS 249.03 kB (83.63 kB gzip); Dashboard chunk 420.27 kB (115.54 kB gzip) loaded on demand |

Before route splitting the single JS bundle was about 689 kB (203 kB gzip). The entry download is
now about 65 % smaller; charts load only when the Dashboard is opened.

### Backend test files (55 tests)

| File | Tests | What is verified |
|---|---|---|
| `server/tests/calendar.test.js` | 10 | Follow-up time saved with the date and defaults to `null`; invalid time (`25:99`, `2pm`) and a time without a date rejected; clearing the date clears the time; time-only update rejected without a date, accepted with a date; timed `.ics` download (content type, attachment filename, one-hour `DTSTART`/`DTEND`, title, location, URL, description, stable UID, 30-minute alarm, CRLF ending); all-day event without a time; one-hour event across midnight (`23:30` → next day `00:30`); escaping of commas and semicolons; no follow-up date → 400; another user's application → 404; invalid id → 400; login required |
| `server/tests/csv.test.js` | 12 | Export only the logged-in user's applications with attachment headers and a header row; quoted notes with comma, quotes and newline survive; header-only file for an empty account; import saves valid rows and reports skipped rows with spreadsheet row numbers (status error at row 3, missing company at row 4); quoted cells with commas, quotes, newlines and BOM; imported rows stay private to the importing user; export → import round trip into a new account keeps all fields (`followUpTime`, status, notes, dates); empty file, missing body, header-only file and missing required columns rejected with clear messages; a time without a date in a row is skipped; login required; parser unit cases (quoted fields, escaped quotes, mixed line endings) and unclosed quote error |
| `server/tests/session.test.js` | 2 | "Sign out everywhere" invalidates both the current token and a second device's token immediately (401 `Your session has ended. Please log in again.`), protected routes reject old tokens, logging in again gives a fresh working session while old tokens stay invalid; login required for `POST /api/auth/logout-all` |
| `server/tests/rateLimitStore.test.js` | 2 | MongoDB rate-limit store increments hits and returns a stable reset time per window; independent counters per key; expired window starts again at 1; `decrement`; `resetKey`; `resetAll` only clears its own prefix and leaves the other limiter's counters |

| File | Tests | What is verified |
|---|---|---|
| `server/tests/auth.test.js` | 9 | Register sets HTTP-only cookie, hashes password with bcrypt (verified with `bcrypt.compare`), returns no password; email normalized to lowercase; invalid registration rejected (short name, bad email, short password, mismatched confirm password, missing fields); duplicate email rejected case-insensitively (409); login + `GET /api/auth/me`; invalid password / unknown email return the same 401 message; logout clears cookie and `/me` returns 401; unauthenticated access blocked on `/api/auth/me`, `/api/applications`, `/api/dashboard/summary`, `POST /api/applications`; tampered token rejected |
| `server/tests/applications.test.js` | 12 | Create persisted in MongoDB for the session user with default status and no `user`/`__v` in the response; validation of required fields, status / job type / work mode enums, impossible dates (`2024-02-31`), invalid follow-up dates, invalid URLs (`javascript:` and plain text) and valid URLs; invalid id → 400, missing id → 404 on GET/PATCH/DELETE; read single application with full details; update status, follow-up date and notes, clear follow-up with `null`, reject invalid status, empty body and empty company name; delete; ownership isolation (second user list empty, GET/PATCH/DELETE on first user's id → 404, `user` field in POST body ignored); search by company and role (case-insensitive, regex characters escaped); filter by status and job type; invalid filter → 400; sort newest / oldest / upcoming follow-up (no-date items last); pagination metadata and out-of-range page; limit > 100 rejected; follow-up filters overdue / today / upcoming with closed applications excluded |
| `server/tests/dashboard.test.js` | 4 | Empty summary for a new user (all 7 statuses with 0, empty lists); real counts by status, activity grouped by application date, recent applications limited to 5 newest first, overdue / due today / upcoming lists excluding closed applications; summary updates after create, update and delete; another user's applications never appear |
| `server/tests/health.test.js` | 4 | `GET /api/health` reports API ok and database connected; unknown `/api/*` returns JSON 404; starting the server with an unreachable MongoDB URI fails fast with exit code 1 and `Failed to start ApplyFlow server`; starting with missing environment variables fails with `Invalid environment configuration` |
| `server/tests/googleAuth.test.js` | 9 | Google OAuth start and callback flow: missing configuration redirects with `oauthError=google_not_configured`; state cookie and Google redirect URL; invalid/mismatched state rejected; new Google account created with `provider: google`; existing account linked by verified email; cancelled consent redirect; callback errors never leak tokens |
| `server/tests/profile.test.js` | 7 | `PATCH /api/auth/profile` updates name, currency, timezone and avatar colour with validation; `POST /api/auth/change-password` requires the current password except for Google-only accounts; `DELETE /api/auth/account` verifies the typed confirmation, deletes the user's applications and clears the cookie |

### Frontend test files (34 tests)

| File | Tests | What is verified |
|---|---|---|
| `client/src/pages/__tests__/Login.test.jsx` | 4 | Empty submit shows validation errors and does not call the API; invalid email shows an error; valid login sends trimmed email, calls the API and navigates to the dashboard; backend error message is displayed |
| `client/src/pages/__tests__/Register.test.jsx` | 3 | Required fields, short password and mismatched passwords are validated without calling the API; valid registration sends all four fields and redirects; duplicate email error from the backend is displayed |
| `client/src/components/applications/__tests__/ApplicationForm.test.jsx` | 7 | Required errors for empty submission (company, role, date); invalid source URL message; date validator rejects impossible dates (`2026-13-45`, `2026-02-30`); valid submission sends the expected payload; button shows "Saving..." while submitting and backend field errors are shown; follow-up time is disabled until a date is set, then submitted with the date; clearing the date clears and disables the time; validator requires a date for a time and a valid `HH:mm` format |
| `client/src/components/common/__tests__/CommonComponents.test.jsx` | 5 | StatusBadge renders label and status class; EmptyState shows title, message and action; ErrorState shows message and calls `onRetry`; Notice shows role and closes; ConfirmDialog focuses Cancel, closes on Escape and restores focus to the trigger |
| `client/src/routes/ProtectedRoute.test.jsx` | 4 | Session loader while initializing; unauthenticated user redirected to login; authenticated user sees protected content; logged-in user sent away from login |
| `client/src/pages/__tests__/Applications.test.jsx` | 8 | Empty state with "Add your first application" link; rows render company, status badge, result summary and view link; search, filters, sort and page are restored from the URL; filter changes are written to the URL and go back to page 1; export button calls the CSV API and triggers a file download; import upload sends the file text and shows the imported/skipped summary with the first bad row; failed import shows the backend error; API error shows error state and the retry button reloads the list |
| `client/src/pages/__tests__/ApplicationDetails.test.jsx` | 3 | Follow-up shows the date and formatted time (`Dec 25, 2026 at 2:30 PM`); "Add to calendar (.ics)" calls the calendar API with the profile timezone and saves `applyflow-<company>.ics`; the button is hidden when no follow-up date is set; a failed download shows an error notice |

Phase 3 added manual browser checks in a temporary `applyflow_visual` database (headless Chrome, 1440×900,
timezone `Asia/Kolkata`): login page Google button disabled with a friendly note when Google is not
configured; dashboard cards link to filtered lists, Needs Attention lists overdue and due-today
items, the sync pill shows `Synced just now`, chart hover tooltips show counts and status breakdown;
applications list shows `Showing 1–6 of 6 applications`, 10/20/50 rows per page, Work Mode filter,
CSV format helper and coloured follow-up states; details page shows the pipeline stepper,
`₹25,000 per month`, inline Mark done / Reschedule and notes editing; the form has the sticky
Cancel/Save bar with INR/USD/EUR/GBP currency and pay period selects; the Follow-ups page shows
the `Asia/Kolkata (GMT+5:30)` timezone label, clickable summary pills and per-row actions. The
temporary database and scripts were removed after the check. Screenshots in `docs/screenshots` were
retaken from that run.

Playwright E2E follow-up (December 21, 2026): the suite passes against the Phase 3 UI (1 passed,
14.6 s including server start). Fixes: the Register step used `getByLabel('Confirm password')`, which
matched both the input and the new "Show confirm password" button, so it now targets
`#confirmPassword`; the browser timezone is fixed to `UTC` in `playwright.config.js`, so the
2:30 PM follow-up becomes a deterministic UTC calendar event (`DTSTART:...T143000Z`); and the
Profile step now checks that Connect Google is disabled with a friendly note when Google OAuth is
not configured on the test server.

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
| 13 | Old token after "Sign out everywhere" | `session.test.js` → "invalidates all existing tokens immediately, including tokens on other devices" | Pass — 401 `Your session has ended. Please log in again.`; new login works, old tokens stay invalid |
| 14 | Reading another user's calendar file or CSV | `calendar.test.js` (other user's `.ics` → 404), `csv.test.js` (export lists only own rows, import is private to the importer) | Pass |
| 15 | Malicious CSV content | `csv.test.js` (escaped quotes, newlines in quoted cells, invalid rows skipped, enum/date validation via the same Zod schema, max 1000 rows, 500 KB limit) | Pass — invalid rows are reported by row number and not saved |

### Additional security and production checks (live, with curl)

| Check | Evidence | Actual result |
|---|---|---|
| Authentication rate limiting | 22 login attempts against the production-mode server after 1 earlier login (run while limits were in memory) | Requests 1–19 → 401; request 20 and later → **429** `Too many login or registration attempts. Please try again later.` |
| Rate limits in MongoDB (after the shared-store change) | 21 login attempts with a test `X-Forwarded-For` address against the dev server; then the counter documents for that test address were deleted | Requests 1–20 → **401** `Invalid email or password`; request 21 → **429** `Too many login or registration attempts. Please try again later.`; counters appeared in `ratelimitcounters` (see section 4) |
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
`second.user@example.com`. Both demo accounts and their 4 sample applications were deleted from
the local database after verification, so the app starts with no demo data.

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
   - The stat card grid wrapped badly at 1280 px. The dashboard now shows one card per status
     (8 cards: Total, Wishlist, Applied, Assessments, Interviews, Offers, Rejected, Withdrawn) so
     the status cards always add up to the total. The grid is 4 × 2 on desktop and 2 columns on
     screens up to 720 px.
   - Charts now honor `prefers-reduced-motion` (animations off when reduced motion is requested).

These were ordinary development bugs found and fixed before delivery. No known open bugs remain
in the tested workflows.

### Improvements from a final review pass

After the first delivery the running app was reviewed again in the browser. These changes were
made and verified (client tests: 25 passed; lint and build pass):

1. **Duplicate or dead topbar button.** "Add Application" appeared both in the topbar and in the
   page heading on My Applications, and did nothing on the Add Application page itself. The
   topbar button is now hidden on `/applications` and `/applications/new`.
2. **Dashboard cards did not match the total.** Wishlist and Withdrawn had no card, so the cards
   could add up to less than "Total Applications". Both cards were added; the status chart
   already showed all 7 statuses.
3. **Filters were lost after viewing an application or refreshing.** Search, status, job type,
   sort and page now live in the URL query string (for example
   `/applications?search=frigga&status=Assessment&page=2`). Filter changes replace the current
   history entry, and the Details, Edit and Delete flows carry the query string back to the list
   and through the "Back to applications" links.
4. **Confirmation dialog accessibility.** The dialog now moves focus to Cancel when it opens,
   keeps Tab focus inside the dialog, locks page scroll, closes on Escape and returns focus to
   the button that opened it (unit test added).
5. **Form Cancel could leave the app.** Cancel used browser history, so opening a form by URL
   and pressing Cancel could go away from ApplyFlow. Cancel now goes to the details page when
   editing and to the list when adding.
6. **React Router console warnings.** The router now sets the `v7_startTransition` and
   `v7_relativeSplatPath` future flags, so the development console shows no router warnings.

The dashboard, applications list and application form screenshots in `docs/screenshots/` were
captured again after these changes.

---

## 5. Follow-up additions (follow-up time, calendar, CSV, split load, sessions, E2E)

Added after the delivery review, all on December 20, 2026:

| Change | How it was checked | Result |
|---|---|---|
| Optional follow-up time and "Add to calendar (.ics)" button | Backend `calendar.test.js` (10 tests), client `ApplicationDetails.test.jsx` (3) and `ApplicationForm.test.jsx` (2 new), Playwright E2E (sets `14:30`, edits, downloads `.ics` and checks the event) | Pass |
| CSV export and import | Backend `csv.test.js` (12 tests), client `Applications.test.jsx` (3 new), Playwright E2E (exports a file and imports one valid + one invalid row) | Pass |
| Lazy-loaded routes / charts on demand | `npm run build`: entry chunk went from ~689 kB (203 kB gzip) to 242.25 kB (81.66 kB gzip); Recharts is in the Dashboard chunk (414.57 kB, 113.82 kB gzip). Client tests (34) and E2E still pass with lazy pages | Pass |
| "Sign out everywhere" | Backend `session.test.js` (2 tests), Playwright E2E (clicks the button and confirms the saved cookie now gets 401) | Pass |
| Shared rate-limit storage in MongoDB | `rateLimitStore.test.js` (2 tests), live 429 check against the dev server described in section 2, and the E2E run (which runs in development mode, so every request used the MongoDB store) | Pass |
| Playwright end-to-end test | `npm run test:e2e` — starts its own API (5001), Vite (5174) and database `applyflow_e2e`, drops the database at the end | **1 passed** (4.5 s) |

The E2E test covers: register → dashboard empty state → add application with follow-up date and
time → details page (formatted time) → edit status to Interview and notes (time kept) → dashboard
real counts (Total 1, Interviews 1) → Follow-ups page (Upcoming, with time) → `.ics` download and
content checks → CSV export and content checks → CSV import (1 valid, 1 invalid row with row
number) → delete both applications → "Sign out everywhere" → old cookie returns 401.

One integration issue was found while building the E2E test: a row-number expectation in the test
itself was wrong (the first data row is spreadsheet row 2, so the bad second row is row 3). The
test was corrected; no application code was changed for it.

## 6. Visual redesign (light theme only)

The interface was restyled after delivery with a vibrant light theme. There is no dark theme. The
changes are CSS, markup and small client helpers only (no API, schema or route change):

- Soft blue-violet gradient page background, frosted white cards, indigo-to-violet buttons and
  rounded status badges. Status colours match everywhere: Wishlist purple, Applied blue,
  Assessment amber, Interview fuchsia, Offer emerald, Rejected rose, Withdrawn slate.
- Sidebar: gradient logo, "Workspace" section label and an active item shown as a gradient pill
  with a white dot. The topbar has a glass effect and the profile pill shows an online dot.
- Dashboard: eight metric cards with coloured icon tiles, a label badge and a hint line; the Total
  card shows the count of new applications in the last 7 days. The status chart has coloured dots
  above the labels and both charts have empty states (the activity empty state links to the add
  form).
- Pages share the same theme: gradient accent bar on headings, soft grouped form sections,
  coloured summary pills on Follow-ups, tiled fields on Application details, gradient 404 number.
- Auth pages: edge-to-edge full-screen split layout. The left pastel brand panel fills the
  viewport height with the eyebrow pill, floating Interview and Offer chips and four feature cards
  (coloured check icon plus a tinted icon pill). The right white panel centres the form. Login
  and Register both have icon inputs, show/hide password toggles and a working "Sign in with
  Google" button (OAuth 2.0). Register also has a live password strength meter and confirm
  match feedback. "Forgot password?" opens `/forgot-password`, backed by
  `POST /api/auth/forgot-password`. On narrow screens the form comes first and the brand panel
  stacks below it.
- Server: Google OAuth 2.0 (authorization code flow with a state cookie and ID token
  verification via `google-auth-library`), `provider` / `googleId` / `avatarUrl` on users, safe
  linking for verified emails, and the password reset request endpoint. Server tests cover
  missing configuration, new and returning Google users, linking, rejected unverified emails
  and the reset request endpoint (server total: 71 passed, including 7 profile tests).
- Profile: the top-right pill is a menu button (Profile & Settings, Active Sessions / Security,
  Log out) with `aria-expanded`, click-outside and Escape close. `/profile` has an account header
  with quick stats, editable name/currency/timezone, avatar colour presets, connected accounts,
  `#security` (change password or set a password for Google-only accounts, Sign out everywhere
  with a confirmation dialog) and a danger zone (CSV export, delete account with typed DELETE
  confirmation). "Sign out everywhere" moved from the sidebar into `/profile#security`.
- Inter font is loaded from Google Fonts with a system-font fallback. `color-scheme: light` keeps
  date, time and scrollbar controls light. `prefers-reduced-motion` turns off hover movement and
  chart animation.

**How it was checked**

- Opened the pages in headless Google Chrome (Playwright, 1440 x 900) against a temporary database
  `applyflow_visual` with example applications created through the real API. That database was
  deleted after the run.
- Reviewed screenshots of login, register, dashboard (empty and with data), applications, add form,
  details and follow-ups. The only console messages were the expected `401` from `/api/auth/me` on
  the guest login and register pages; there were no page errors.
- Password toggle was checked in the browser (`type` changes to `text`, label changes to "Hide
  password").
- Mobile 390 x 844 check: `document.documentElement.scrollWidth` was 390 on `/login` and
  `/dashboard`, so there is no horizontal overflow.
- After the review cleanup: ESLint exit 0, frontend tests 34 passed, production build exit 0
  (entry 244.91 kB / 82.51 kB gzip, CSS 44.43 kB / 8.89 kB gzip).
- All seven screenshots in `docs/screenshots/` were retaken from the redesigned app. The normal
  development database was not changed.

## 7. Not covered / limitations of this testing

- The Playwright suite has one test for the main desktop workflow. Mobile layouts, error paths and
  multi-user isolation are covered by API and component tests, not by browser tests. The E2E test
  uses the installed Google Chrome (`channel: 'chrome'`) and was not run in CI.
- All executed tests used a local MongoDB instance; the Atlas connection-string path is
  configured but was not exercised against a live Atlas cluster.
- Rate limiting is intentionally skipped in `NODE_ENV=test`; the MongoDB store is tested
directly, and the 429 response was verified live (sections 2 and 5). Multi-instance behaviour
with several servers at the same time was not load-tested.
- CSV import has no preview or duplicate detection, and the calendar file contains one follow-up
event per application (no automatic sync with calendars).
