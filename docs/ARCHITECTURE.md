# ApplyFlow — Architecture

## 1. High-level overview

ApplyFlow is a two-part application in one repository (npm workspaces):

```
ApplyFlow/
├── client/   React single-page application (Vite)
├── server/   Express REST API + MongoDB (Mongoose)
└── docs/     Architecture, API, testing and Code0 documents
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
| Middleware | `middleware/*.js` | Auth, Zod validation, rate limiting, 404 and error handling |
| Controllers | `controllers/*.js` | Read request, call service, send consistent JSON response |
| Services | `services/*.js` | Business logic: hashing, token signing, ownership-scoped queries, aggregation |
| Validators | `validators/*.js` | Zod schemas for registration, login, application create/update and query params |
| Models | `models/User.js`, `models/Application.js` | Mongoose schemas, enums, indexes, toJSON transforms |
| Utils | `utils/*.js` | `asyncHandler`, `AppError`, public application serializer, UTC date helpers, shared enums |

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
  password (10 salt rounds) → user saved → JWT signed with `{ sub: userId }` → HttpOnly cookie set.
- **Login**: email lowercased → user loaded with `+password` → `bcrypt.compare` → generic
  "Invalid email or password" on any failure (no account enumeration) → JWT cookie set.
- **Cookie options**: `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, `maxAge: 7 days`,
  `secure: true` in production.
- **Frontend**: tokens are never stored in `localStorage`. `AuthContext` calls `GET /api/auth/me`
  on load; if the cookie is valid the user is logged in. Axios sends cookies with every request.
- **Route guards**: `ProtectedRoute` redirects guests to `/login` (and returns them to the
  original page after login). `PublicOnlyRoute` sends logged-in users to `/dashboard`.
- **Logout**: clears the cookie; frontend state is reset.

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
  password (hash)    applicationDate, status, followUpDate, notes
  timestamps         timestamps
```

Enums are defined once in `server/src/utils/constants.js` and reused by both Mongoose schemas and
Zod validators so the API and database accept exactly the same values.

## 7. Date handling

`applicationDate` and `followUpDate` are calendar dates, not timestamps. The API accepts
`YYYY-MM-DD` strings and stores them as UTC midnight (`2026-12-24T00:00:00.000Z`).

- Invalid calendar dates such as `2024-02-31` are rejected (JavaScript would otherwise roll them over).
- "Today" is the UTC calendar day on both server and client helpers, so overdue/today/upcoming
  results are consistent regardless of server or browser timezone.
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
- `context/AuthContext.jsx` — the only global state: `user`, `initializing`, `login`, `register`, `logout`.
- Page-local state handles data loading, errors, filters and forms. Each page shows:
  loading state → error state with retry → empty state → real content, plus success notices.
- `utils/validation.js` contains pure validation functions shared by components and tests.
- Charts use Recharts and respect `prefers-reduced-motion` (animations disabled for users who
  request reduced motion).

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

## 11. Security measures

| Risk | Mitigation |
|---|---|
| Password theft from DB | bcrypt hashing, `select: false`, never serialized |
| XSS stealing token | JWT in HttpOnly cookie (not readable by JavaScript) |
| CSRF | `SameSite=Lax` cookie + same-origin deployment + CORS allow-list |
| Brute force | `authLimiter` 20 requests / 15 min on login and register |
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

## 13. Key design decisions

1. **Monorepo with npm workspaces** — one `npm install`, one `npm run dev` for both apps.
2. **JWT in an HTTP-only cookie** — safer than `localStorage` for XSS and simpler than a refresh-token
   system for this scope.
3. **UTC date-only storage** — avoids timezone drift for dates that are really calendar days.
4. **Services layer** — keeps controllers small and makes ownership/aggregation logic easy to test.
5. **Zod for both auth and applications** — one validation approach, reusable by query strings.
6. **Recharts for charts** — declarative React charts, sufficient for two dashboard charts.
7. **Plain CSS with custom properties** — no UI framework; full control of the light SaaS theme,
   small dependency surface.
