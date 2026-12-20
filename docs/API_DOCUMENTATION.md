# ApplyFlow — API Documentation

Base URL: `http://localhost:5000/api` (development) or `/api` on the same origin (production).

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
  "salary": "25,000 per month",
  "applicationDate": "2026-12-20T00:00:00.000Z",
  "status": "Assessment",
  "followUpDate": "2026-12-24T00:00:00.000Z",
  "notes": "Referred by college senior.",
  "createdAt": "2026-12-20T09:31:12.000Z",
  "updatedAt": "2026-12-20T09:35:40.000Z"
}
```

### `POST /api/applications`

Request (required fields: `companyName`, `jobRole`, `jobType`, `workMode`, `applicationDate`):

```json
{
  "companyName": "Frigga Cloud Labs",
  "jobRole": "Software Developer Intern",
  "jobType": "Internship",
  "workMode": "Remote",
  "location": "Pune, India",
  "salary": "25,000 per month",
  "applicationDate": "2026-12-20",
  "status": "Applied",
  "followUpDate": "2026-12-24",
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
- `location`, `jobDescription`, `salary`, `notes`: optional strings (max lengths 120 / 5000 / 100 / 5000)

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
| `followUp` | `overdue` / `today` / `upcoming` | — | Follow-up window (UTC day); excludes Rejected/Withdrawn |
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

Follow-up windows (UTC calendar day): `overdue` = before today, `today` = today, `upcoming` = after today.

### `GET /api/applications/:id`

Response `200`: `{ "success": true, "message": "Application fetched successfully", "data": { } }`

Errors: `400` `"Invalid application ID"` (not a valid MongoDB ObjectId), `404` `"Application not found"` (missing or owned by another user), `401`.

### `PATCH /api/applications/:id`

Partial update: send only the fields to change. At least one valid field is required.

```json
{ "status": "Assessment", "followUpDate": "2026-12-24", "notes": "Online coding test" }
```

To clear the follow-up date send `{ "followUpDate": null }`. Empty strings for required text
fields (e.g. `{ "companyName": "" }`) are rejected. Unknown fields are ignored.

Response `200`: `{ "success": true, "message": "Application updated successfully", "data": { } }`

Errors: `400` invalid id / no fields / validation error, `404` not found, `401`.

### `DELETE /api/applications/:id`

Response `200`: `{ "success": true, "message": "Application deleted successfully", "data": { } }`

Errors: `400` invalid id, `404` not found, `401`.

---

## Dashboard

### `GET /api/dashboard/summary`

Requires auth cookie. All values are calculated from the logged-in user's applications.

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
      { "date": "2026-12-10", "count": 1 },
      { "date": "2026-12-15", "count": 1 },
      { "date": "2026-12-18", "count": 1 },
      { "date": "2026-12-20", "count": 1 }
    ],
    "recentApplications": [ { } ],
    "upcomingFollowUps": [ { } ],
    "dueTodayFollowUps": [ { } ],
    "overdueFollowUps": [ { } ]
  }
}
```

- `byStatus` always lists all 7 statuses in fixed order.
- `activity` groups by UTC date of `applicationDate`, sorted ascending, keeping the last 30 dates with data.
- `recentApplications`: latest 5 by creation time.
- `upcomingFollowUps`: follow-up date after today, open statuses only, up to 10.
- `dueTodayFollowUps`, `overdueFollowUps`: follow-up date today / before today, open statuses only, up to 20 each.

Errors: `401`.

---

## Unknown routes

`GET /api/anything-else` → `404`:

```json
{ "success": false, "message": "Route not found: GET /api/anything-else" }
```
