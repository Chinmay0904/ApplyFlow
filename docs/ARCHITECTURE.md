# ApplyFlow — Architecture

## 1. High-level overview

ApplyFlow is a two-part application in one repository (npm workspaces):

```
ApplyFlow/
├── client/        React single-page application (Vite)
├── server/        Express REST API + MongoDB (Mongoose)
├── e2e/           Playwright end-to-end test and database teardown
├── playwright.config.js
└── docs/          Architecture, API, testing and Code0 documents
```

```
┌──────────────────────────┐        HTTPS / JSON         ┌───────────────────────────┐
│  React SPA (client/)     │  Axios withCredentials      │  Express API (server/)     │
│  React Router + Context  │ ──────────────────────────► │  routes → middleware →     │
│  Pages, components, UI   │ ◄────────────────────────── │  controllers → services    │
│  states (loading/error)  │  { success, message, data } │  → Mongoose models         │
└──────────────────────────┘                             └─────────────┬─────────────┘
                                                                       │ MongoDB driver
                                                                       ▼
                                                             ┌───────────────────┐
                                                             │  MongoDB          │
                                                             │  users            │
                                                             │  applications     │
                                                             └───────────────────┘
```

In development Vite serves the React app on port 5173 and proxies `/api` to Express on port 5000.
In production Express serves both `/api/*` and the built React files from `client/dist`.

## 2. Backend layers

| Layer | Files | Responsibility |
|---|---|---|
| Config | `config/env.js`, `config/db.js` | Validate environment with Zod at startup; connect Mongoose |
| Routes | `routes/*.js` | URL mapping, middleware wiring, HTTP methods only |
| Middleware | `middleware/*.js` | Auth (token version check), Zod validation, rate limiting (`mongoRateLimitStore.js`), 404 and error handling |
| Controllers | `controllers/*.js` | Read request, call service, send consistent JSON or file response |
| Services | `services/*.js` | Business logic: hashing, token signing/revocation, ownership-scoped queries, aggregation, CSV export/import |
| Validators | `validators/*.js` | Zod schemas for registration, login, application create/update, CSV import and query params |
| Models | `models/User.js`, `models/Application.js`, `models/Resource.js` | Mongoose schemas, enums, indexes, activity history and toJSON transforms |
| Utils | `utils/*.js` | `asyncHandler`, `AppError`, public application serializer, UTC date helpers, shared enums, CSV parser/writer (`csv.js`), iCalendar builder (`ics.js`) |

**Why a services layer?** Controllers stay short and readable, and business rules (for example
"every application query must include the current user") live in one testable place.

## 3. Request lifecycle

1. Request reaches Express (`src/app.js`).
2. Global middleware: Helmet → CORS (with credentials) → `express.json` → cookie-parser → API rate limiter.
3. Route middleware for protected routes: `authMiddleware` reads the JWT cookie, verifies it and
   loads the user from MongoDB. `req.user` is the only source of the user id.
4. `validate(schema, 'body' | 'query')` parses input with Zod. Unknown fields are stripped.
   On failure a 400 response is returned with `errors: [{ field, message }]`.
5. Controller calls the service and sends `{ success, message, data }` with a proper status code.
6. Errors thrown as `AppError` (or unexpected errors) reach `errorMiddleware`, which maps them
   to a consistent JSON error response. Stack traces are never sent in production.

## 4. Authentication design

- **Registration**: Zod validates fields → service checks duplicate email → bcrypt hashes the
  password (10 salt rounds) → user saved → JWT signed with `{ sub: userId, tv: tokenVersion }` →
  HttpOnly cookie set.
- **Login**: email lowercased → user loaded with `+password` → `bcrypt.compare` → generic
  "Invalid email or password" on any failure (no account enumeration) → JWT cookie set with the
  user's current `tokenVersion`.
- **Session revocation**: `authMiddleware` compares the `tv` claim with the user's stored
  `tokenVersion`. `POST /api/auth/logout-all` increments `tokenVersion`, so every token issued
  earlier stops working at once. Normal logout only clears the cookie.
- **Password reset**: reset links use 32 bytes of crypto randomness. Only a SHA-256 digest and
  30-minute expiry are stored. Successful use is single-use and increments `tokenVersion`.
  SMTP delivery uses Nodemailer; in development without SMTP, the URL is logged for local testing.
- **Cookie options**: `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, `maxAge: 7 days`,
  `secure: true` in production.
- **Frontend**: tokens are never stored in `localStorage`. `AuthContext` calls `GET /api/auth/me`
  on load; if the cookie is valid the user is logged in. Axios sends cookies with every request.
- **Route guards**: `ProtectedRoute` redirects guests to `/login` (and returns them to the
  original page after login). `PublicOnlyRoute` sends logged-in users to `/dashboard`.
- **Logout**: clears the cookie; frontend state is reset. **Sign out everywhere** (sidebar) calls
  `POST /api/auth/logout-all`, which also revokes all existing tokens.

## 5. User data isolation

Isolation is enforced in the database query itself, not only in the UI:

```js
Application.find({ _id: id, user: userId })
Application.findOneAndUpdate({ _id: id, user: userId }, { $set: payload })
Application.findOneAndDelete({ _id: id, user: userId })
```

- `userId` always comes from `req.user._id` (from the verified JWT and loaded user), never from
  request parameters or body. Unknown fields such as `user` in a POST/PATCH body are stripped by Zod.
- Reading, updating or deleting another user's application returns `404 Application not found`
  (not `403`) so the API does not confirm that the record exists.
- Dashboard aggregations and list queries always `$match` / filter on the owning user.
- Invalid MongoDB ObjectIds return `400 Invalid application ID` before any query runs.

## 6. Data model

```
User (1) ───────< Application (many)
  _id                user: ObjectId ref User
  name               companyName, jobRole, jobType, location, workMode
  email (unique)     jobDescription, sourceUrl, salary
  password (hash)    applicationDate, status, followUpDate, followUpTime, notes
  tokenVersion       activityLog, timestamps
  timestamps

User (1) ───────< Resource (many)
  _id                user: ObjectId ref User
                     kind (resume | link), label, url, tag
                     timestamps

RateLimitCounter (one collection, not linked to a user)
  _id: "<prefix><ip>"  count  expiresAt (TTL index)
```

Enums are defined once in `server/src/utils/constants.js` and reused by both Mongoose schemas and
Zod validators so the API and database accept exactly the same values.

## 7. Date handling

`applicationDate` and `followUpDate` are calendar dates, not timestamps. The API accepts
`YYYY-MM-DD` strings and stores them as UTC midnight (`2026-12-24T00:00:00.000Z`).
`followUpTime` is a separate optional `HH:mm` string. It is rejected without a follow-up date and
cleared automatically when the date is cleared. Calendar files use it as a floating local time,
so the event appears at that clock time in the user's own timezone.

- Invalid calendar dates such as `2024-02-31` are rejected (JavaScript would otherwise roll them over).
- "Today" is resolved in the user's timezone (or the request `tz` value) and falls back to UTC,
  so overdue/today/upcoming results stay consistent for each user.
- Query ranges: overdue `< today`, due today `[today, tomorrow)`, upcoming `>= tomorrow`.
- Follow-ups for closed applications (Rejected, Withdrawn) are excluded from follow-up lists.

## 8. Dashboard aggregation

`GET /api/dashboard/summary` computes everything for the logged-in user on each request:

| Value | How it is calculated |
|---|---|
| `byStatus` | `Application.aggregate` group by `status`; mapped onto the full status list with zeros |
| `total` | Sum of `byStatus` counts |
| `activity` | Aggregate group by UTC date string of `applicationDate`, sorted, last 30 days with data |
| `recentApplications` | Latest 5 by `createdAt` |
| `overdueFollowUps` / `dueTodayFollowUps` / `upcomingFollowUps` | Queries with date ranges, open statuses only |

The frontend re-fetches the summary whenever the Dashboard mounts (for example after creating,
updating or deleting applications on other pages). There is no cache and no hardcoded number.

## 9. Frontend structure and state

- `api/axiosInstance.js` — one Axios instance with `baseURL: '/api'` and `withCredentials: true`.
  A response interceptor converts backend errors into readable `Error` objects with `message`,
  `status` and `fieldErrors`.
- `context/AuthContext.jsx` — the only global state: `user`, `initializing`, `login`, `register`, `logout`, `logoutAll`.
- `App.jsx` lazy-loads every page with `React.lazy` and one shared `Suspense` fallback. The entry
  chunk no longer contains Recharts; the Dashboard chunk loads when the dashboard opens.
- Page-local state handles data loading, errors, filters and forms. Each page shows:
  loading state → error state with retry → empty state → real content, plus success notices.
- `utils/validation.js` contains pure validation functions shared by components and tests.
- `utils/download.js` turns a Blob (CSV or `.ics` response) into a browser download.
- Charts use Recharts and respect `prefers-reduced-motion` (animations are disabled for users
  who request reduced motion).
- Visual design is a single light theme in `styles/global.css` (CSS custom properties, gradients,
  soft shadows, `color-scheme: light`). There is no dark theme. The Inter font is loaded in
  `index.html` from Google Fonts with a system-font fallback.

## 10. Error handling and API contract

Success:

```json
{ "success": true, "message": "Application created successfully", "data": { } }
```

Error:

```json
{ "success": false, "message": "Status must be one of: Wishlist, Applied, ...", "errors": [ { "field": "status", "message": "..." } ] }
```

| Status | Meaning |
|---|---|
| 200 | OK (fetch, update, delete, logout) |
| 201 | Created (register, create application) |
| 400 | Validation error, invalid id, invalid query |
| 401 | Missing/invalid/expired session, invalid login |
| 404 | Missing application or unknown route |
| 409 | Duplicate email |
| 429 | Rate limit exceeded |
| 503 | Database unavailable |

Application documents include an optional `activityLog` array. Create and update operations append
typed events in the service layer; old documents without the field remain valid and the UI shows a
creation-date fallback.

## 11. Security measures

| Risk | Mitigation |
|---|---|
| Password theft from DB | bcrypt hashing, `select: false`, never serialized |
| XSS stealing token | JWT in HttpOnly cookie (not readable by JavaScript) |
| CSRF | `SameSite=Lax` cookie + same-origin deployment + CORS allow-list |
| Brute force | `authLimiter` 20 requests / 15 min on login and register; `apiLimiter` 500 / 15 min on all `/api` routes. Counters live in MongoDB with a TTL index, shared by all processes and kept across restarts |
| Stolen or old token | JWT includes `tokenVersion`; "Sign out everywhere" increments it and invalidates all older tokens |
| Injection | Zod validation; Mongoose casting; regex search input escaped |
| IDOR (other users' records) | Ownership check in every query; user id only from session |
| Open redirect / bad links | `sourceUrl` restricted to http(s); rendered with `rel="noopener noreferrer"` |
| Info leaks | Generic login errors; no stack traces in production; Helmet headers |
| Bad config | Environment schema validated at startup |
| Duplicate registration race | Unique index + duplicate-key (11000) handling → 409 |

## 12. Production setup

- `npm run build` produces `client/dist`.
- With `NODE_ENV=production`, Express serves static files from `client/dist` and returns
  `index.html` for non-`/api` paths, so React Router routes work on refresh.
- Unknown `/api/*` paths return JSON 404 instead of `index.html`.
- Cookies become `Secure` over HTTPS.
- `trust proxy` is enabled for correct secure cookies behind reverse proxies.

## 13. CSV export/import and calendar files

- **CSV export** (`GET /api/applications/export`) reads all applications of the session user,
  writes the fixed column list with `utils/csv.js` (UTF-8 BOM, CRLF, quotes around commas, quotes
  and newlines) and returns it as an attachment.
- **CSV import** (`POST /api/applications/import`) parses text with a small RFC 4180-style parser
  (quoted cells, escaped quotes, embedded newlines, CRLF/LF, BOM), maps columns by header name,
  then validates each row with the same `createApplicationSchema` used by `POST /api/applications`.
  Valid rows are saved; invalid rows are skipped and returned with their spreadsheet row number
  (header = row 1). Limits: 500 KB and 1000 data rows per request.
- **Calendar file** (`GET /api/applications/:id/calendar`) uses `utils/ics.js` to build one RFC 5545
  `VEVENT`: a one-hour floating-time event with a 30-minute alarm when `followUpTime` is set, or an
  all-day event otherwise. Text is escaped and long lines are folded at 75 octets. The UID is
  derived from the application id and follow-up date/time so a repeated download updates the same
  event in most calendar apps. The service checks ownership and requires a follow-up date.
- All three endpoints sit behind `authMiddleware` and query data with `user: req.user._id`.

## 14. Key design decisions

1. **Monorepo with npm workspaces** — one `npm install`, one `npm run dev` for both apps.
2. **JWT in an HTTP-only cookie** — safer than `localStorage` for XSS and simpler than a refresh-token
   system for this scope.
3. **UTC date-only storage** — avoids timezone drift for dates that are really calendar days.
4. **Services layer** — keeps controllers small and makes ownership/aggregation logic easy to test.
5. **Zod for both auth and applications** — one validation approach, reusable by query strings.
6. **Recharts for charts** — declarative React charts, sufficient for two dashboard charts.
7. **Plain CSS with custom properties** — no UI framework; full control of the light SaaS theme,
   small dependency surface.
