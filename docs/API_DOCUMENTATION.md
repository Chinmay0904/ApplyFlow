# ApplyFlow — API Documentation

Base URL: `http://localhost:5000/api` (development) or `/api` on the same origin (production).

SMTP password reset configuration uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`,
`EMAIL_FROM`, and `CLIENT_URL` (the browser origin used in reset links). Google OAuth is not
implemented; there are no Google OAuth API routes or active Google environment variables. A future
implementation would need client ID/secret and a registered callback such as
`http://localhost:5000/api/auth/google/callback`.

## Conventions

- Request and response bodies are JSON.
- Authentication uses the JWT stored in an **HTTP-only cookie named `token`**. Send it with
  `credentials: 'include'` / Axios `withCredentials: true`.
- Response shape:

```json
{ "success": true, "message": "Human readable text", "data": {} }
```

- Error shape:

```json
{ "success": false, "message": "What went wrong", "errors": [ { "field": "status", "message": "..." } ] }
```

- `errors` (field list) appears for validation failures. Success responses for list endpoints
  also include `pagination`.
- Dates in requests use `YYYY-MM-DD` (calendar date, stored as UTC midnight). Date fields in
  responses are ISO strings (`2026-12-24T00:00:00.000Z`) or `null`.
- `followUpTime` is an optional 24-hour `HH:mm` string (for example `14:30`). It is only valid
  together with a `followUpDate`. Clearing the date also clears the time.
- CSV and calendar endpoints return file data (`text/csv`, `text/calendar`), not JSON.

## Status codes

| Code | Used for |
|---|---|
| 200 | Successful fetch/update/delete/logout |
| 201 | User registered, application created |
| 400 | Validation error, invalid id, invalid query parameter |
| 401 | Not logged in, invalid/expired token, invalid login credentials |
| 404 | Application not found (also used when the record belongs to another user), unknown route |
| 409 | Email already registered |
| 429 | Rate limit exceeded |
| 503 | Database unavailable |

---

## Health

### `GET /api/health`

No authentication.

Response `200`:

```json
{
  "success": true,
  "message": "ApplyFlow API is healthy",
  "data": { "status": "ok", "database": "connected", "uptime": 42, "environment": "development" }
}
```

---

## Authentication

### `POST /api/auth/register`

Rate limited (20 requests / 15 min per IP).

Request:

```json
{
  "name": "Chinmay Demo",
  "email": "chinmay.demo@example.com",
  "password": "Password123",
  "confirmPassword": "Password123"
}
```

Validation: name 2–100 chars; valid email (normalized to lowercase); password 8–72 chars;
`confirmPassword` must match.

Response `201` (sets `Set-Cookie: token=...; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800`, plus
`Secure` in production):

```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "user": { "id": "6b27a037e635346dac6447cc", "name": "Chinmay Demo", "email": "chinmay.demo@example.com", "createdAt": "2026-12-20T09:30:31.643Z" }
  }
}
```

Errors: `400` invalid data (e.g. `"Passwords do not match"`), `409` `"An account with this email already exists"`, `429` too many attempts.

### `POST /api/auth/login`

Rate limited (20 requests / 15 min per IP).

Request: `{ "email": "chinmay.demo@example.com", "password": "Password123" }`

Response `200`: same shape as register, sets the auth cookie.

Errors: `400` invalid data, `401` `"Invalid email or password"`, `429` too many attempts.

### `POST /api/auth/logout`

Clears the auth cookie.

Response `200`:

```json
{ "success": true, "message": "Logged out successfully", "data": {} }
```

### `POST /api/auth/logout-all`

Requires auth cookie. **Sign out everywhere.** Increments the user's token version, so every JWT
issued before this request (on this device and on all other devices) stops working immediately,
and clears the cookie.

Response `200`:

```json
{ "success": true, "message": "Logged out from all devices successfully", "data": {} }
```

Errors: `401` when not logged in. Later requests with an old token return `401`
`"Your session has ended. Please log in again."`. Logging in again issues a new token that works;
old tokens stay invalid.

### `GET /api/auth/me`

Requires auth cookie.

Response `200`:

```json
{
  "success": true,
  "message": "Current user fetched successfully",
  "data": { "user": { "id": "...", "name": "Chinmay Demo", "email": "chinmay.demo@example.com", "createdAt": "..." } }
}
```

Errors: `401` when not logged in or the token is invalid/expired.

User object fields: `id`, `name`, `email`, `provider` (`local` | legacy values kept for old records), `avatarUrl`
(string, empty when not set), `avatarColor` (`indigo` | `violet` | `emerald` | `amber` | `rose` | `sky`),
`currency` (`INR` | `USD`), `timezone` (IANA name, empty means browser timezone), `createdAt`.

### `PATCH /api/auth/profile`

Requires auth cookie. Send any of the fields below (at least one):

```json
{ "name": "Alex Morgan", "currency": "USD", "timezone": "Asia/Kolkata", "avatarColor": "emerald" }
```

- `name`: 2–100 characters.
- `currency`: `INR` or `USD`.
- `timezone`: a valid IANA timezone name (or empty).
- `avatarColor`: one of the six avatar colour presets.

Response `200` with the updated `user` object. Errors: `400` invalid value or empty body, `401`
not logged in.

### `POST /api/auth/change-password`

Requires auth cookie. Rate limited (20 requests / 15 min per IP).

Request for an account with a local password:

```json
{ "currentPassword": "Password123", "newPassword": "NewPassword456", "confirmPassword": "NewPassword456" }
```

A legacy account without a password sets its first password with `newPassword` and
`confirmPassword` (no `currentPassword`). The password is hashed with bcrypt, the token
version is incremented (old sessions end) and a fresh cookie is set for the current device.

Response `200` with the updated `user` object. Errors: `400` wrong current password, short or
mismatched new password, `401` not logged in.

### `DELETE /api/auth/account`

Requires auth cookie. Permanently deletes the user record, every application and every saved
resource that belongs to it, then clears the auth cookie. Other users' records are not touched.

Response `200`: `{ "success": true, "message": "Account deleted successfully", "data": {} }`.

Errors: `401` not logged in.

### `POST /api/auth/forgot-password`

Rate limited (20 requests / 15 min per IP). No authentication.

Request: `{ "email": "chinmay.demo@example.com" }`

Response `200` (same generic message for every valid email, so the endpoint never reveals whether
an account exists):

```json
{
  "success": true,
  "message": "If an account exists for this email, password reset instructions will be sent.",
  "data": {}
}
```

When an account exists, ApplyFlow stores only a SHA-256 token hash with a 30-minute expiry and
sends a reset link through SMTP. If SMTP is not configured outside production, the reset URL is
written to the server console for local testing. Production without SMTP returns the same generic
response and does not expose a reset token. Errors: `400` invalid email, `429` too many attempts.

### `POST /api/auth/reset-password`

Rate limited. Request: `{ "token": "...", "password": "NewPassword123", "confirmPassword": "NewPassword123" }`.
The token is single-use; a successful reset hashes the new password, clears reset fields, and
increments `tokenVersion` to revoke every existing session. Response `200` contains a generic
success message. Invalid or expired tokens return `400`.

---

## Applications

All application endpoints require the auth cookie. Every query is limited to the logged-in
user's records. Request body fields other than the documented ones (for example `user`) are ignored.

### Application object

```json
{
  "_id": "6b27a060e635346dac6447dd",
  "companyName": "Frigga Cloud Labs",
  "jobRole": "Software Developer Intern",
  "jobType": "Internship",
  "location": "Pune, India",
  "workMode": "Remote",
  "jobDescription": "Build MERN features and REST APIs.",
  "sourceUrl": "https://friggacloud.com/careers",
  "salary": "25,000",
  "salaryCurrency": "INR",
  "salaryPeriod": "per month",
  "applicationDate": "2026-12-20T00:00:00.000Z",
  "status": "Assessment",
  "followUpDate": "2026-12-24T00:00:00.000Z",
  "followUpTime": "14:30",
  "notes": "Referred by college senior.",
  "activityLog": [
    { "type": "created", "message": "Application created", "createdAt": "2026-12-20T09:31:12.000Z" }
  ],
  "createdAt": "2026-12-20T09:31:12.000Z",
  "updatedAt": "2026-12-20T09:35:40.000Z"
}
```

`activityLog` defaults to an empty array for older documents. Entries use `created`,
`status_changed`, `follow_up_updated`, `follow_up_completed`, `notes_updated`, or `details_edited`.
`GET /api/applications/:id` returns the persisted history; the details page falls back to the
application creation timestamp when an older record has no history.

### `POST /api/applications`

Request (required fields: `companyName`, `jobRole`, `jobType`, `workMode`, `applicationDate`):

```json
{
  "companyName": "Frigga Cloud Labs",
  "jobRole": "Software Developer Intern",
  "jobType": "Internship",
  "workMode": "Remote",
  "location": "Pune, India",
  "salary": "25,000",
  "salaryCurrency": "INR",
  "salaryPeriod": "per month",
  "applicationDate": "2026-12-20",
  "status": "Applied",
  "followUpDate": "2026-12-24",
  "followUpTime": "14:30",
  "sourceUrl": "https://friggacloud.com/careers",
  "jobDescription": "Build MERN features and REST APIs.",
  "notes": "Referred by college senior."
}
```

Rules:
- `jobType`: `Internship` | `Full-Time` | `Part-Time`
- `workMode`: `Remote` | `Hybrid` | `On-site`
- `status`: `Wishlist` | `Applied` | `Assessment` | `Interview` | `Offer` | `Rejected` | `Withdrawn` (default `Applied`)
- `sourceUrl`: empty or a valid `http(s)` URL
- `followUpDate`: `YYYY-MM-DD`, `null` or omitted
- `followUpTime`: `HH:mm` (24-hour), `null` or omitted; requires a `followUpDate` (otherwise `400 "Set a follow-up date before adding a follow-up time"`)
- `location`, `jobDescription`, `salary`, `notes`: optional strings (max lengths 120 / 5000 / 100 / 5000)
- `salaryCurrency`: optional `INR` | `USD` | `EUR` | `GBP` or empty string; `salaryPeriod`: optional `per month` | `per year` | `LPA` or empty string. Older records with only a free-text `salary` keep working; the client shows currency and period only when they are set.

Response `201`:

```json
{ "success": true, "message": "Application created successfully", "data": { } }
```

Errors: `400` (e.g. `"Status must be one of: ..."`, `"Application date must be a valid date in YYYY-MM-DD format"`, `"Source URL must be a valid http(s) URL"`), `401`.

### `GET /api/applications`

Query parameters:

| Parameter | Values | Default | Description |
|---|---|---|---|
| `search` | text (max 100) | — | Case-insensitive match on `companyName` or `jobRole` |
| `status` | one of the 7 statuses | — | Exact status filter |
| `jobType` | `Internship` / `Full-Time` / `Part-Time` | — | Job type filter |
| `workMode` | `Remote` / `Hybrid` / `On-site` | — | Work mode filter |
| `followUp` | `overdue` / `today` / `upcoming` | — | Follow-up window, compared in `tz` (UTC when omitted); excludes Rejected/Withdrawn |
| `tz` | IANA timezone (e.g. `Asia/Kolkata`) | `UTC` | Timezone used to resolve "today" for follow-up filters; invalid values return `400` |
| `sort` | `newest` / `oldest` / `followUp` | `newest` | `followUp` sorts ascending by follow-up date, without a date last |
| `page` | integer ≥ 1 | `1` | Page number |
| `limit` | integer 1–100 | `8` | Page size |

Response `200`:

```json
{
  "success": true,
  "message": "Applications fetched successfully",
  "data": [ { } ],
  "pagination": { "page": 1, "limit": 8, "total": 4, "totalPages": 1 }
}
```

Errors: `400` invalid query value (e.g. status not in enum, limit > 100), `401`.

Follow-up windows: `overdue` = before today, `today` = today, `upcoming` = after today, where
today is the calendar date in `tz` (UTC calendar day when `tz` is omitted).

### `GET /api/applications/:id`

Response `200`: `{ "success": true, "message": "Application fetched successfully", "data": { } }`

Errors: `400` `"Invalid application ID"` (not a valid MongoDB ObjectId), `404` `"Application not found"` (missing or owned by another user), `401`.

### `PATCH /api/applications/:id`

Partial update: send only the fields to change. At least one valid field is required.

```json
{ "status": "Assessment", "followUpDate": "2026-12-24", "notes": "Online coding test" }
```

To clear the follow-up date send `{ "followUpDate": null }`; this also clears `followUpTime` unless
a new time is sent. Sending a time without any date on the record returns `400`. Empty strings for
required text fields (e.g. `{ "companyName": "" }`) are rejected. Unknown fields are ignored.

Response `200`: `{ "success": true, "message": "Application updated successfully", "data": { } }`

Errors: `400` invalid id / no fields / validation error, `404` not found, `401`.

### `DELETE /api/applications/:id`

Response `200`: `{ "success": true, "message": "Application deleted successfully", "data": { } }`

Errors: `400` invalid id, `404` not found, `401`.

### `GET /api/applications/export`

Downloads **all** applications of the logged-in user (newest first) as a CSV file.

Headers:

```text
Content-Type: text/csv; charset=utf-8
Content-Disposition: attachment; filename="applyflow-applications-YYYY-MM-DD.csv"
```

- File starts with a UTF-8 BOM and uses CRLF line endings (opens correctly in Excel).
- Columns: `companyName, jobRole, jobType, location, workMode, sourceUrl, salary,
  applicationDate, status, followUpDate, followUpTime, notes, jobDescription`.
- Dates are `YYYY-MM-DD`; an empty follow-up date or time is an empty cell.
- A user with no applications receives the header row only.

Errors: `401`.

### `POST /api/applications/import`

Imports applications from CSV text. Request:

```json
{ "csv": "companyName,jobRole,jobType,workMode,applicationDate,status,notes\nAcme Corp,Frontend Intern,Internship,Remote,2026-12-01,Applied,Referred by friend\n" }
```

- Required header columns (case-insensitive): `companyName`, `jobRole`, `jobType`, `workMode`,
  `applicationDate`. Other known columns (`location`, `sourceUrl`, `salary`, `status`,
  `followUpDate`, `followUpTime`, `notes`, `jobDescription`) are optional; unknown columns are
  ignored. The export header is accepted as-is.
- Supports quoted cells, escaped quotes (`""`), commas and newlines inside quotes, CRLF or LF
  line endings and a UTF-8 BOM.
- Each row is validated with the same rules as `POST /api/applications`. Valid rows are saved;
  invalid rows are skipped and reported.
- Row numbers in `errors` are spreadsheet row numbers: the header is row 1, the first data row is
  row 2. At most 20 errors are returned, while `skipped` counts all skipped rows.
- Limits: CSV text up to 500,000 characters (about 500 KB) and 1000 data rows per request.
- Empty optional cells behave like an empty form field (`status` empty → `Applied`).

Response `200`:

```json
{
  "success": true,
  "message": "Imported 2 of 4 applications",
  "data": {
    "totalRows": 4,
    "imported": 2,
    "skipped": 2,
    "errors": [
      { "row": 3, "message": "Status must be one of: Wishlist, Applied, Assessment, Interview, Offer, Rejected, Withdrawn" },
      { "row": 4, "message": "Company name is required" }
    ]
  }
}
```

Errors: `400` `"CSV content is required"`, `"CSV file is empty"`, `"CSV is missing required columns: ..."`,
`"CSV file has no data rows to import"`, `"CSV can contain at most 1000 data rows in one import"`,
`"CSV contains an unclosed quoted value"`, `401`. Imported records belong to the logged-in user.

### `GET /api/applications/:id/calendar`

Downloads an iCalendar (RFC 5545) file for the application's follow-up. Requires a follow-up date.
Optional query: `tz` (IANA timezone, e.g. `Asia/Kolkata`); invalid values return `400`.
Event details:

- With `followUpTime`: a one-hour event at that clock time. Without `tz` the time is floating
  (`DTSTART:YYYYMMDDTHHmmss`); with `tz` it is converted to UTC (`DTSTART:YYYYMMDDTHHmmssZ`).
  A display alarm fires 30 minutes before in both cases.
- Without `followUpTime`: an all-day event (`DTSTART;VALUE=DATE`, `DTEND;VALUE=DATE` next day).
- `SUMMARY`: `Interview: Company (Role)` for status `Interview`, `Assessment: ...` for status
  `Assessment`, otherwise `Follow-up: ...`. `DESCRIPTION` lists status, role, job type, location,
  salary, source URL and notes. Text is escaped per RFC 5545 and long lines are folded.
- `UID` is stable for the same application and follow-up date/time, so downloading again updates
  the same calendar event in most calendar apps.

Headers:

```text
Content-Type: text/calendar; charset=utf-8
Content-Disposition: attachment; filename="applyflow-<company-slug>.ics"
```

Example body:

```text
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//ApplyFlow//Application Tracker//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
BEGIN:VEVENT
DTSTART:20261224T143000
DTEND:20261224T153000
UID:applyflow-6b27a060e635346dac6447dd-20261224T1430@applyflow.app
DTSTAMP:20261220T093540Z
SUMMARY:Interview: Frigga Cloud Labs (Software Developer Intern)
DESCRIPTION:Status: Interview\nRole: Software Developer Intern...
LOCATION:Pune\, India\, Hybrid
URL:https://friggacloud.com/careers
STATUS:CONFIRMED
BEGIN:VALARM
ACTION:DISPLAY
DESCRIPTION:Interview reminder
TRIGGER:-PT30M
END:VALARM
END:VEVENT
END:VCALENDAR
```

Errors: `400` invalid id, `400` `"Set a follow-up date before downloading a calendar file"` when no
follow-up date is set, `404` not found or owned by another user, `401`.

---

## Dashboard

### `GET /api/dashboard/summary`

Requires auth cookie. All values are calculated from the logged-in user's applications.
Optional query: `tz` (IANA timezone) resolves which follow-ups are `today` or `overdue`;
without it the UTC calendar day is used.

Response `200`:

```json
{
  "success": true,
  "message": "Dashboard summary fetched successfully",
  "data": {
    "total": 4,
    "byStatus": [
      { "status": "Wishlist", "count": 0 },
      { "status": "Applied", "count": 1 },
      { "status": "Assessment", "count": 1 },
      { "status": "Interview", "count": 1 },
      { "status": "Offer", "count": 1 },
      { "status": "Rejected", "count": 0 },
      { "status": "Withdrawn", "count": 0 }
    ],
    "activity": [
      { "date": "2026-12-10", "count": 1, "byStatus": { "Applied": 1 } },
      { "date": "2026-12-15", "count": 2, "byStatus": { "Applied": 1, "Interview": 1 } },
      { "date": "2026-12-18", "count": 1, "byStatus": { "Offer": 1 } },
      { "date": "2026-12-20", "count": 1, "byStatus": { "Assessment": 1 } }
    ],
    "recentApplications": [ { } ],
    "upcomingFollowUps": [ { } ],
    "dueTodayFollowUps": [ { } ],
    "overdueFollowUps": [ { } ]
  }
}
```

- `byStatus` always lists all 7 statuses in fixed order.
- `activity` groups by UTC date of `applicationDate`, sorted ascending, keeping the last 30 dates with data; each entry also carries `byStatus` counts for the chart tooltip.
- `recentApplications`: latest 5 by creation time.
- `upcomingFollowUps`: follow-up date after today, open statuses only, up to 10.
- `dueTodayFollowUps`, `overdueFollowUps`: follow-up date today / before today, open statuses only, up to 20 each. Today is resolved in `tz` when provided.

Errors: `400` invalid `tz`, `401`.

### `GET /api/dashboard/follow-up-count`

Requires auth cookie. Optional query: `tz` (IANA timezone, default `UTC`). Used by the sidebar
Follow-ups badge.

Response `200`:

```json
{
  "success": true,
  "message": "Follow-up count fetched successfully",
  "data": { "overdue": 1, "today": 1, "total": 2 }
}
```

`total` is overdue + due today and counts open applications only (Rejected and Withdrawn are
excluded). Errors: `400` invalid `tz`, `401`.

---

## Resumes & Links (Resources)

All resource endpoints require the auth cookie. Every query is limited to the logged-in user's
records. A resource is either a resume version (`kind: "resume"`) or a quick link
(`kind: "link"`).

### Resource object

```json
{
  "_id": "6756a1f0c2b3d4e5f6a7b8c9",
  "kind": "resume",
  "label": "Backend Java Resume",
  "url": "https://drive.google.com/file/d/example/view",
  "tag": "Backend",
  "createdAt": "2026-12-21T10:00:00.000Z",
  "updatedAt": "2026-12-21T10:00:00.000Z"
}
```

### `GET /api/resources`

Response `200` with `data` = array of the user's resources, newest updated first.

### `POST /api/resources`

Request: `{ "kind": "resume", "label": "Backend Java Resume", "url": "https://...", "tag": "Backend" }`

- `kind`: `resume` or `link`.
- `label`: 1–80 characters.
- `url`: valid `http(s)` URL, up to 500 characters.
- `tag`: optional, up to 60 characters (target role for resumes or link type for quick links).

Response `201` with the created resource. Errors: `400` validation error, `401`.

### `PATCH /api/resources/:id`

Request: any of `label`, `url`, `tag` (at least one). Response `200` with the updated resource.
Errors: `400` invalid id/body, `404` not found or owned by another user, `401`.

### `DELETE /api/resources/:id`

Response `200` with the deleted resource. Errors: `400` invalid id, `404` not found or owned by
another user, `401`.

---

## Unknown routes

`GET /api/anything-else` → `404`:

```json
{ "success": false, "message": "Route not found: GET /api/anything-else" }
```
