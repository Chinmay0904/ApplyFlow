# ApplyFlow — Code0 Usage Report

> **STATUS: ALL FIVE ACTIVITIES RECORDED — ACTIVITIES 1–2 WITH CODE0; ACTIVITIES 3–5 BY ANTIGRAVITY**
>
> Activities 1 (Architecture Review) and 2 (Backend API Review) are genuine Code0 activities,
> documented with Code0's findings and Antigravity's independent source-code cross-check.
> Activities 3–5 were completed by **Antigravity**, not Code0, because the Code0/OpenRouter
> free-model quota was exhausted before the submission deadline. Antigravity's work is clearly
> labelled below and must not be presented as Code0 usage.
>
> Code0 was **not** used by the coding agent that built this project. Development work
> (Antigravity / coding agent) does not count as Code0 usage.
>
> **Honesty note:** Activities 1–2 use only the supplied Code0 findings/contradictions and the
> actual source cross-checks. Activities 3–5 use the actual Antigravity source review, commands
> and outputs. Do not add fabricated Code0 prompts, responses, screenshots or evidence.

## Status summary

| # | Activity | Timing | Status |
|---|---|---|---|
| 1 | Architecture Review | Backend and frontend structure created | COMPLETED — documented below |
| 2 | Backend API Review | Application CRUD APIs implemented | COMPLETED — documented below |
| 3 | React Form Validation | Add/Edit Application form implemented | COMPLETED — ANTIGRAVITY (not Code0) |
| 4 | Real Bug Investigation | After frontend and backend integration | COMPLETED — ANTIGRAVITY (not Code0) |
| 5 | Testing and Code Review | After major features completed | COMPLETED — ANTIGRAVITY (not Code0) |

## How the activities were handled

> **Scope note (added after the deadline):** The workflow below describes the genuine Code0
> activities. Activities 1–2 were completed with Code0. Activities 3–5 could not use Code0
> because the Code0/OpenRouter free-model quota was exhausted, so Antigravity completed them
> instead; see the clearly labelled sections below.

For Activities 1–2, the Code0 workflow was:

1. Open the `ApplyFlow` folder in VS Code with the Code0 extension installed.
2. Paste the prepared prompt into Code0 **without changing its meaning** (for Activity 4,
   replace the placeholder with the real bug and steps).
3. Copy the actual summary of Code0's suggestions into "Code0's Actual Suggestions".
4. Record which suggestions you accepted and which you rejected or changed, and why.
5. Independently verify the behaviour with the suggested commands or tests. Paste the real
   output (or a short exact summary) into "Commands or Tests Executed" and "Actual Result".
6. Save real screenshots or output files under `docs/screenshots/code0/` (create the folder when
   you have real evidence) and list the file names under "Screenshots or Evidence".
7. Update the status table above, then update the Code0 summary table in `README.md` with the
   verified outcomes. Keep this file factual.

Project files you can point Code0 to are listed per activity. Prompts below are the exact
prompts from the assessment brief.

---

## Activity 1 — Architecture Review

- **Activity Number:** 1
- **Activity Name:** Architecture Review
- **Objective:** Ask Code0 to review the ApplyFlow MERN architecture and identify architectural
  problems, unnecessary complexity, missing separation of concerns and possible security issues.
  Then cross-check the relevant findings against the current source code without changing any
  application files.
- **Date:** December 22, 2026 (date this activity was recorded)
- **Project Files Reviewed:** The Code0 review findings supplied for this report point to
  `client/src/pages/Applications.jsx`, `client/src/components/applications/ApplicationRow.jsx`,
  `client/src/components/layout/Topbar.jsx`, `server/src/controllers/dashboardController.js` and
  `server/src/routes/dashboardRoutes.js`. Antigravity's cross-check also read
  `server/src/utils/dateUtils.js`, `server/src/validators/applicationValidators.js`,
  `server/src/services/applicationService.js`, `server/src/controllers/applicationController.js`,
  `client/src/utils/validation.js` and `client/src/components/applications/ApplicationForm.jsx`
  as supporting files.

- **Exact prompt used with Code0** (the original prompt from the assessment brief, used unchanged):

  > Review the current MERN project architecture. Inspect the frontend, backend, MongoDB models, routes, controllers, and middleware. Identify architectural problems, unnecessary complexity, missing separation of concerns, and possible security issues. Suggest improvements without changing files automatically.

- **Summary of Code0's actual architecture review:** Code0 reviewed the project architecture and
  gave five recommendations. It reported that the large Applications page mixes several
  responsibilities (filtering, search, sorting, pagination, deletion and CSV import/export), that
  `ApplicationRow.jsx` imports a helper from `Topbar.jsx` and so couples two unrelated components,
  that the dashboard timezone input `req.query.tz` is not validated at the route or controller
  boundary, that follow-up validation logic is duplicated, and that large React pages contain too
  much logic and could use reusable hooks or components. The review text supplied for this report
  lists the five findings in order; it does not include separate priority labels (such as High,
  Medium or Low). The table below keeps Code0's original order and does not re-prioritise or
  reword the findings.

- **All five recommendations with their original priority position:**

  | # | Recommendation (Code0's finding) | Priority assigned by Code0 |
  |---|---|---|
  | 1 | `Applications.jsx` combines filtering, search, sorting, pagination, deletion, CSV import and export logic. | Position 1 in Code0's original list |
  | 2 | `ApplicationRow.jsx` imports `getInitials` from `Topbar.jsx`, creating unnecessary component coupling. | Position 2 in Code0's original list |
  | 3 | Dashboard timezone input `req.query.tz` is not validated at the route/controller boundary. | Position 3 in Code0's original list |
  | 4 | Follow-up validation logic is duplicated. | Position 4 in Code0's original list |
  | 5 | Large React pages contain too much logic and could benefit from reusable hooks/components. | Position 5 in Code0's original list |

  **Note on priorities:** no separate priority labels were part of the Code0 review text supplied
  for this report. Only the original list order is preserved. If Code0 showed explicit priority
  labels in the review session, record them here verbatim.

- **Changes Accepted:** None yet. All five recommendations remain open and have not been
  implemented.
- **Changes Rejected or Modified:** None.
- **No application source files were modified** while preparing this activity record. Only
  `docs/CODE0_USAGE.md` was updated.

- **Independent Verification (Antigravity source-code cross-check):** The three checks below were
  performed by Antigravity as an independent read-only cross-check of the current source code.
  Code0 proposed the findings; the line references below are from the current files at the time
  of this record.

  **Check 1 — Applications page responsibilities (Code0 finding 1)**
  - Result: **Confirmed.** `client/src/pages/Applications.jsx` (414 lines) handles search,
    filtering, sorting, pagination, deletion and CSV import/export in one page component.
  - Some UI pieces are already separated into child components, imported at lines 5–12:
    `ApplicationFilters`, `ApplicationRow`, `Pagination`, `ConfirmDialog`.
  - Evidence in `client/src/pages/Applications.jsx`:
    - Line 4: `useDebouncedValue` hook for search.
    - Line 30: `DEFAULT_FILTERS`; line 32: `SAMPLE_CSV`.
    - Line 38: `readFilters(searchParams)`; lines 59–60: debounced search and filter state;
      line 81: `appliedSearch`.
    - Line 104: `fetchApplications` (list request with search, filters, sort and paging).
    - Lines 69–73: `deleteTarget`, `deleting`, `exporting`, `importing`, `csvHelpOpen` state.
    - Line 149: `handleDelete`; line 170: `handleExport`; line 188: `handleImportFile`.
    - Line 273: file input `onChange={handleImportFile}`; line 407: `ConfirmDialog`
      `onConfirm={handleDelete}`.

  **Check 2 — Component dependency (Code0 finding 2)**
  - Result: **Confirmed.** `client/src/components/applications/ApplicationRow.jsx` line 4 imports
    `getInitials` from `../layout/Topbar.jsx`; the function is used at line 31 to draw the
    company avatar initials.
  - `getInitials` is a named export of `client/src/components/layout/Topbar.jsx` at line 29.
  - Other files also import it from `Topbar.jsx`: `client/src/pages/ApplicationDetails.jsx`
    line 32, `client/src/pages/Dashboard.jsx` line 25 and `client/src/pages/Profile.jsx` line 8.
  - A shared utility module would be a cleaner location, as Antigravity reported.

  **Check 3 — Dashboard timezone validation (Code0 finding 3)**
  - Result: **Confirmed.** `req.query.tz` is not validated at the dashboard route or controller
    boundary. This is a validation consistency issue, not a confirmed crash vulnerability.
  - Evidence:
    - `server/src/controllers/dashboardController.js` line 4:
      `getDashboardSummary(req.user._id, req.query.tz || 'UTC')`; line 13:
      `getFollowUpCount(req.user._id, req.query.tz || 'UTC')`.
    - `server/src/routes/dashboardRoutes.js` lines 8–9: both routes use only `authMiddleware`
      and `asyncHandler`. No validation middleware is applied.
    - `server/src/services/dashboardService.js` line 14 and line 98 call
      `startOfTodayInTimezone(tz)` with the raw value.
    - `server/src/utils/dateUtils.js` lines 26–34: `isValidTimezone`; lines 37–38:
      `todayDateOnlyInTimezone` falls back to `'UTC'` when the value is invalid, so a bad
      timezone does not crash and does not return an error. Lines 49–50:
      `startOfTodayInTimezone` uses that fallback.
    - Other endpoints are stricter: `server/src/controllers/applicationController.js`
      lines 84–87 validate `req.query.tz` and return 400 for an invalid timezone;
      `server/src/validators/applicationValidators.js` lines 174–189 define a Zod `tz` rule
      for list queries.

  **Supporting source references for findings 4 and 5 (read-only inspection, not one of the
  three requested cross-checks):**
  - Finding 4 (duplicated follow-up validation): the same rule and message,
    "Set a follow-up date before adding a follow-up time", appears in
    `server/src/validators/applicationValidators.js` line 104 (create) and line 124 (update),
    and again in `server/src/services/applicationService.js` lines 171–172. The client repeats
    the follow-up time rule in `client/src/utils/validation.js` lines 123–127
    ("Add a follow-up date before adding a follow-up time") and in
    `client/src/components/applications/ApplicationForm.jsx` line 44, which clears
    `followUpTime` when the date is cleared.
  - Finding 5 (large pages): current line counts are `Applications.jsx` 414,
    `ApplicationDetails.jsx` 584, `Profile.jsx` 620, `Calendar.jsx` 350 and `Dashboard.jsx` 307
    (from `wc -l` on December 22, 2026). One reusable hook already exists:
    `client/src/hooks/useDebouncedValue.js`. These references support the finding; they were not
    part of the three requested checks.

- **Antigravity's verification summary:** Findings 1, 2 and 3 are confirmed in the current source.
  Finding 3 is a validation consistency issue; the service falls back to UTC and does not crash.
  Findings 4 and 5 were not among the three requested verification checks; supporting line
  references are listed above.

- **Commands or Tests Executed:** Read-only source inspection with code search and file reads,
  plus `wc -l` to confirm page sizes. No test suite or lint command was run for this activity,
  because no application code was changed. No commands were invented or re-run for a different
  purpose.
- **Actual Result:** Activity 1 complete. Code0's five recommendations are recorded in their
  original order. Antigravity confirmed findings 1, 2 and 3 from the current source. No
  application source files were modified, and no recommendation has been implemented yet.
- **Screenshots or Evidence:** No screenshots were captured for this activity. The evidence is
  the file paths and line numbers listed in the checks above. Code0's review output (if saved
  separately) can be added under `docs/screenshots/code0/` later.

---

## Activity 2 — Backend API Review

- **Activity Number:** 2
- **Activity Name:** Backend API Review
- **Date:** December 22, 2026 (date this activity was recorded)
- **Project Files Reviewed:** `server/src/app.js`, `server/src/routes/authRoutes.js`,
  `applicationRoutes.js`, `dashboardRoutes.js`, `resourceRoutes.js`,
  `server/src/controllers/authController.js`, `applicationController.js`,
  `dashboardController.js`, `resourceController.js`, `server/src/services/authService.js`,
  `applicationService.js`, `dashboardService.js`, `resourceService.js`,
  `server/src/middleware/authMiddleware.js`, `rateLimiter.js`, `mongoRateLimitStore.js`,
  `validate.js`, `errorMiddleware.js`, `server/src/models/User.js`, `Application.js`,
  `Resource.js`, `server/src/validators/authValidators.js`, `applicationValidators.js`,
  `resourceValidators.js`, `server/src/utils/dateUtils.js`, `csv.js`, `ics.js`,
  `server/src/config/env.js` and `server/package.json`. Server test names were searched only to
  identify existing coverage; test files were not executed.

- **Exact Code0 prompt used:** The verbatim prompt typed into the Code0 session was not included
  in the report supplied for this cross-check. Antigravity did not invent one. The prepared
  Activity 2 prompt from the assessment brief is:

  > Review the application CRUD APIs in this project. Inspect the Express routes, controllers, Mongoose queries, request validation, HTTP status codes, and error handling. Check whether users can access or modify other users' application records. Identify bugs and suggest specific corrections.

  **Project owner action:** if the prompt used in the Code0 session was different (the reported
  findings cover a wider backend scope than this prepared prompt), replace the quote above with
  the exact prompt before submission.

- **Summary of Code0's original findings (recorded once; the duplicate copy in the supplied
  report was ignored):** Code0 reviewed the ApplyFlow backend across architecture,
  authentication, application APIs, dashboard APIs, security, performance and code quality. The
  concrete findings available in the supplied report are the four contradictory points resolved
  below and the five recommendations classified below. The supplied report contained no separate
  priority labels.

- **Changes Accepted:** None. All recommendations remain unimplemented.
- **Changes Rejected or Modified:** None implemented. Recommendation classifications are below.
- **No application source files were modified** during this cross-check. Only
  `docs/CODE0_USAGE.md` was updated.

### Contradictions discovered and how Antigravity resolved them

| # | Contradiction in Code0's report | Antigravity source-code finding |
|---|---|---|
| 1 | Login has no rate limiting; `authLimiter` covers login, registration, forgot password and reset password. | **The second statement is correct; the first is incorrect.** `server/src/routes/authRoutes.js` line 29 (register), line 30 (login), line 34 (forgot-password), line 35 (reset-password) and lines 37–42 (change-password) use `authLimiter`. `server/src/middleware/rateLimiter.js` lines 27–35 set 20 requests per 15 minutes per IP, stored in MongoDB; the limiter is skipped only when `NODE_ENV=test` (line 33). `server/src/app.js` line 51 also applies the global `apiLimiter` (500 requests per 15 minutes, `rateLimiter.js` lines 14–21) to every `/api` route. Routes without `authLimiter` are logout (line 31), logout-all (line 32), me (line 33), profile (line 36) and delete account (line 44); these still use the global limiter and, except logout, `authMiddleware`. No auth endpoint lacks baseline rate limiting. |
| 2 | Dashboard timezone validation is missing; dashboard routes validate the timezone. | **The first statement is correct; the second is incorrect.** `server/src/routes/dashboardRoutes.js` lines 8–9 apply only `authMiddleware` and `asyncHandler`, with no validator. `server/src/controllers/dashboardController.js` lines 4 and 13 pass `req.query.tz || 'UTC'` directly. `server/src/utils/dateUtils.js` lines 26–34 validate a timezone; lines 37–38 and 49–50 make an invalid value silently fall back to `'UTC'`. An invalid IANA timezone is therefore **silently defaulted to UTC**, not rejected and not crashing. By contrast, the application list rejects an invalid `tz` with 400 (`server/src/validators/applicationValidators.js` lines 174–189) and the calendar download rejects it with 400 (`server/src/controllers/applicationController.js` lines 84–86). |
| 3 | The `(user, status)` MongoDB index is both present and missing. | **It is present.** `server/src/models/Application.js` line 25 indexes `user`; lines 140–143 define `{ user: 1, createdAt: -1 }`, `{ user: 1, status: 1 }`, `{ user: 1, followUpDate: 1 }` and `{ user: 1, applicationDate: -1 }`. The claim that `(user, status)` is missing is incorrect. `Resource.js` line 11 indexes `user` and line 61 defines `{ user: 1, kind: 1, createdAt: -1 }`. The `User` email field has a unique index from the schema. The only optional index gap found is that `listResources` queries `{ user }` sorted by `updatedAt` (`server/src/services/resourceService.js` lines 21–23), which none of the existing compound indexes covers; that would only matter if one user had a very large resource list. |
| 4 | SameSite=Lax and CORS provide strong CSRF protection. | **Supported as a baseline, with no automatic vulnerability.** The auth cookie has `httpOnly: true`, `secure: isProduction`, `sameSite: 'lax'`, `path: '/'` (`server/src/controllers/authController.js` lines 16–23). CORS allows only origins in `CLIENT_ORIGIN` with `credentials: true` and rejects other origins (`server/src/app.js` lines 29–46); Helmet is enabled at line 27. State-changing API routes use POST/PATCH/DELETE with JSON bodies and require the auth cookie; no CSRF token middleware exists. SameSite=Lax blocks the cookie on cross-site POST/PATCH/DELETE requests, and CORS blocks untrusted browser origins from sending credentialed requests. Additional CSRF protection (a token or an explicit Origin check) is optional hardening, not a confirmed vulnerability. |

### Antigravity's independent verification (read-only source cross-check)

Antigravity verified the findings below directly from the current source code. This is an
independent cross-check, not work performed by Code0.

**Authentication**
- Validation: Zod schemas validate registration, login, forgot/reset password, profile,
  change-password and login payloads (`server/src/validators/authValidators.js` lines 3–26 and
  the other exported schemas; the profile timezone rule is at lines 47–56).
- Hashing and comparison: bcrypt with `SALT_ROUNDS = 10` (`authService.js` line 11);
  `bcrypt.hash` on registration (line 107), password reset (line 67) and password change
  (`changePassword`, starting line 176); `bcrypt.compare` on login (line 137) and current-password
  checks in `changePassword`. Login returns the same generic message for an unknown email, a
  passwordless account and a wrong password (`loginUser`, lines 125–143).
- JWT: `signToken` signs `{ sub, tv }` with `JWT_SECRET` and `JWT_EXPIRES_IN` (`authService.js`
  lines 93–96). `authMiddleware` reads the cookie (line 14), verifies the token (line 22),
  checks the subject is an ObjectId (line 27), loads the user from MongoDB (line 31) and
  compares `tv` with `user.tokenVersion` (line 37) before setting `req.user` (line 41).
- Cookies and logout: cookie flags are above. Logout clears the cookie only (`authController.js`
  lines 53–54); an already-copied JWT stays valid until expiry. `logout-all` calls
  `revokeAllSessions`, which increments `tokenVersion` (`authController.js` lines 62–64).
  Password change and reset also increment `tokenVersion` (`authService.js` lines 70 and the
  `changePassword` flow). This is the documented session model, not a bug.
- Password reset: token is 32 random bytes as hex (`authService.js` line 27), stored as a SHA-256
  hash (lines 14–15 and 28), expires after 30 minutes (lines 12 and 29), is checked with
  hash + expiry (lines 61–64), cleared after use (lines 68–69) and revokes old sessions (line 70).
  `forgotPassword` always returns the same generic response and catches errors
  (`authController.js` lines 119–131).
- Reset URL logging: when SMTP is **not** configured and `NODE_ENV` is not production, the reset
  URL including the token is written to the server log (`authService.js` lines 34–36). In
  production without SMTP, line 25 returns early: no token is created and the endpoint still
  answers with the generic success message. The logging is an intentional development fallback,
  but the token would be exposed if non-production logs were shared.
- Google authentication: `google-auth-library` is listed in `server/package.json` line 22 and is
  not imported anywhere in `server/src`; there are no OAuth routes or Google env settings. The
  legacy `provider`/`googleId` fields still exist in `User.js` (lines 33–43) and are used for
  backward compatibility: conditional password requirement (lines 22–31), `sanitizeUser` and
  `changePassword` setting `provider = 'both'` (`authService.js` lines 80 and 198), the profile
  screen (`client/src/pages/Profile.jsx` line 122) and `server/tests/profile.test.js` lines
  113–131. The dependency is genuinely unused; the fields are not fully unused.

**Application API**
- CRUD and ownership: all application routes require `authMiddleware`
  (`applicationRoutes.js` line 25). Every read/write query includes `user: userId`
  (`applicationService.js` lines 59, 131, 151, 209, 223, 243; `resourceService.js` lines 21,
  36, 50); invalid ObjectIds return 400 through `assertValidId`
  (`applicationService.js` lines 21–25, 130, 150, 222), and a missing record or another user's
  record returns 404. No IDOR path was found in the application, resource, CSV, calendar or
  dashboard code. Existing tests named for ownership are in `server/tests/applications.test.js`
  line 180, `csv.test.js` line 128, `calendar.test.js` line 169, `resources.test.js` line 86 and
  `dashboard.test.js` line 93; they were not run in this cross-check.
- Search, filter, sort and pagination: query validation is in
  `applicationValidators.js` lines 157–189 (`search` max 100, page max 100000, limit max 100,
  default limit 8, enum filters and sort). The service escapes regex input (`applicationService.js`
  lines 27–29 and 61–63), builds the owner-scoped filter (lines 58–85), supports newest/oldest or
  follow-up sort with an aggregation (lines 87–118) and returns `total`, `totalPages` (lines
  120–126). The `skip = (page - 1) * limit` formula is correct (line 90).
- Follow-up validation: creation requires a date when a time is present
  (`applicationValidators.js` lines 99–106); update rejects a time with a null date (lines
  109–127); the service checks a time-only update against the stored record
  (`applicationService.js` lines 167–174); the model also constrains `followUpTime` format
  (`Application.js`, `followUpTime` field). Duplication exists, as Code0 reported, but create and
  update rules intentionally differ.
- CSV import/export: request body text is capped at 500,000 characters
  (`applicationValidators.js` line 133) and the global JSON limit is 1 MB (`app.js`). Import
  caps at 1000 data rows (`applicationService.js` lines 48 and 295–296), parses the whole file
  with `parseCsv` (line 274), validates each row with the create schema and saves rows one by
  one with `await Application.create` inside the loop (around lines 330–345). Export loads all
  of one user's applications with `find({ user: userId }).sort({ createdAt: -1 })` (line 243)
  and builds one CSV string in memory. Both are bounded for normal project scale; a very large
  export or a 1000-row import could be slower, which is a potential improvement, not a bug.
- Calendar/ICS: the controller validates an optional `tz` and returns 400 for an invalid value
  (`applicationController.js` lines 84–86), reuses the owner-scoped `getApplicationForCalendar`
  service (lines 233–239) and calls `buildFollowUpIcs` (line 90). `ics.js` escapes text (line
  44), folds lines at 75 octets (line 53), converts timed events to UTC when a valid timezone is
  supplied (lines 32–42 and 145–153) and builds all-day events otherwise (lines 154–157).
- Controller/service separation: `applicationController.js`, `resourceController.js` and
  `dashboardController.js` mostly delegate to services; only the calendar controller contains
  extra request-level logic (timezone validation and the download filename, lines 82–99), and
  `authController.js` handles cookies/HTTP responses. The claim that business logic sits in
  controllers is mostly not supported by the current code.
- Ownership duplication: the `{ _id: id, user: userId }` filter is repeated in
  `applicationService.js` lines 131, 151, 209 and 223 and `resourceService.js` lines 36 and 50.
  This is real duplication, but each query is explicit and scoped correctly; a shared helper is
  optional maintenance work, not a correctness fix.

**Dashboard and database**
- Query count and parallelism: `getDashboardSummary` (`dashboardService.js` lines 12–87) runs
  six database operations inside `Promise.all` at line 18: two `Application.aggregate` calls
  (lines 19 and 23) and four `Application.find` calls (lines 36, 37, 42 and 51).
  `getFollowUpCount` runs two `countDocuments` calls in `Promise.all` (`dashboardService.js`
  `getFollowUpCount`). All are parallel, not sequential.
- User scoping: every dashboard query filters on `userObjectId`, built from `req.user._id`
  (`dashboardController.js` lines 4 and 13; `dashboardService.js` lines 13, 20, 24, 36, 37, 43,
  52, 97, 104 and 109).
- Index support: the dashboard queries use `user`, `user + createdAt` and `user + followUpDate`
  filters/sorts, which the indexes at `Application.js` lines 140–143 cover. The status counts
  aggregate matches `user` only and can use the `user` index. No query in this project justifies
  a new Application index. A `{ user: 1, updatedAt: -1 }` index could help only the resource
  list query noted above if that collection grows large.
- Timezone handling: the dashboard timezone gap is confirmed above; other timezone flows are
  validated (`authValidators.js` lines 47–56, `applicationValidators.js` lines 174–189 and
  `applicationController.js` lines 84–86).
- Scale: six parallel queries plus two count queries per dashboard load are reasonable for this
  project's single-user dashboard scale. No benchmark or load test was run, and none is needed
  to accept the current design; caching or pre-aggregation would be over-engineering here.

**Confirmed findings, potential improvements and incorrect claims**

| Category | Item | Reason |
|---|---|---|
| Confirmed issue (low risk) | Dashboard `tz` is not validated and silently falls back to UTC. | `dashboardRoutes.js` lines 8–9, `dashboardController.js` lines 4 and 13, `dateUtils.js` lines 26–50. |
| Confirmed behavior (security consideration) | Password reset URL is logged when SMTP is not configured in non-production. | `authService.js` lines 25 and 34–36. Production without SMTP silently skips token creation. |
| Confirmed unused dependency | `google-auth-library` is unused. | `server/package.json` line 22; no import in `server/src`. Legacy user fields are still referenced. |
| Confirmed duplication (low priority) | Follow-up validation message and owner filters are repeated. | `applicationValidators.js` lines 99–127, `applicationService.js` lines 167–174 and 131/151/209/223, `resourceService.js` lines 36/50. |
| Potential improvement | Add the same `tz` validation used by the applications API to dashboard routes/controller. | Small consistency fix; current behavior is safe fallback, not a crash. |
| Potential improvement | Optional `{ user: 1, updatedAt: -1 }` index for `listResources` sorting. | Only the resource list queries `{ user }` sorted by `updatedAt` (`resourceService.js` lines 21–23); benefit depends on actual list size. |
| Potential improvement | CSV import saves rows sequentially; export builds one in-memory string. | `applicationService.js` lines 242–270 and 273–360; acceptable at the 500 KB and 1000-row caps. |
| Incorrect finding | Login has no rate limiting. | `authRoutes.js` line 30 uses `authLimiter`; `rateLimiter.js` lines 27–35 allow 20 attempts per 15 minutes per IP. |
| Incorrect finding | Dashboard routes validate the timezone. | `dashboardRoutes.js` lines 8–9 have no validator. |
| Incorrect finding | The `(user, status)` index is missing. | Present at `Application.js` line 141. |
| Unsupported / mostly already done | Move business logic from controllers into services. | Controllers already delegate to services; only minor calendar request logic remains. |
| Partly supported | Remove unused Google fields and dependencies or implement OAuth. | The dependency is unused; the `provider`/`googleId` fields are still used for legacy compatibility and tested behavior. OAuth is not needed for this scope. |
| Cannot verify | Exact Code0 prompt/session output, any priority labels, or findings beyond the supplied summary. | The raw Code0 session transcript was not supplied; only the summarized findings and contradictions above were available. |

**Recommendations worth considering later**

1. **Add dashboard timezone validation — Valid and worthwhile.** Small consistency fix; it makes
   invalid input return 400 like the applications API instead of silently using UTC. No crash or
   data leak exists today.
2. **Extract a shared ownership query helper — Valid but low priority.** It would remove repeated
   `{ _id, user }` filters in services, but current scoping is explicit and correct.
3. **Deduplicate follow-up validation — Valid but low priority.** A shared rule/message helper
   would reduce drift, but the create, update and stored-record rules differ.
4. **Move business logic from controllers into services — Incorrect based on the actual code.**
   Most of this separation already exists.
5. **Remove unused Google sign-in fields and dependencies or implement OAuth — Valid but low
   priority (dependency removal only).** Remove `google-auth-library` if no Google flow is
   planned; keep the compatibility fields unless a migration is designed. OAuth is not needed
   for the assessment scope.

- **Commands or Tests Executed:** Read-only source inspection using code search and file reads.
  No test suite, lint, build, server start, browser check, API request or database write was
  run. Existing test names were searched in `server/tests` only to identify coverage; no test
  was executed or claimed as passing.
- **Actual Result:** Activity 2 cross-check complete. Contradictions 1–3 were resolved in favor
  of the current source code: login is rate-limited, dashboard timezone values are not validated
  and silently fall back to UTC, and the `(user, status)` index exists. SameSite=Lax plus the
  CORS allow-list gives a strong baseline against cross-site requests; no CSRF token is present
  and no vulnerability is claimed. No application source files were modified and no
  recommendation was implemented.
- **Screenshots or Evidence:** No screenshots were captured for this activity. The evidence is
  the file paths and line numbers above. Code0's session output (if saved separately by the
  project owner) can be added under `docs/screenshots/code0/` later.

---

## Activity 3 — React Form Validation (Antigravity-assisted; not Code0)

> **Tool used:** Antigravity (coding agent), **not Code0**. Code0/OpenRouter free-model quota was
> exhausted before the submission deadline, so this activity was performed directly by Antigravity.
> No Code0 prompt, response or screenshot is claimed for this activity.
>
> **Task used:** Review the actual frontend forms for required fields, date/URL/email/password/
> numeric validation, error messages, loading states, duplicate submission prevention,
> frontend/backend validation consistency, and existing form tests. Record confirmed bugs,
> improvements, file paths, function/component names, source evidence, severity and user impact.
> Do not modify application code for the review.

- **Activity Number:** 3
- **Activity Name:** React Form Validation
- **Date:** December 22, 2026
- **Project Files Reviewed:** `client/src/pages/Login.jsx` (`Login`),
  `client/src/pages/Register.jsx` (`Register`), `client/src/pages/ForgotPassword.jsx`
  (`ForgotPassword`), `client/src/pages/ResetPassword.jsx` (`ResetPassword`),
  `client/src/components/applications/ApplicationForm.jsx` (`ApplicationForm`, `FieldError`),
  `client/src/pages/AddApplication.jsx` (`AddApplication`), `client/src/pages/EditApplication.jsx`
  (`EditApplication`), `client/src/pages/ApplicationDetails.jsx` (`handleReschedule`,
  `handleSaveNotes`), `client/src/pages/FollowUps.jsx` (`FollowUps`),
  `client/src/components/common/FollowUpItem.jsx` (`FollowUpItem`), `client/src/pages/Profile.jsx`
  (`Profile`, `TypedDeleteDialog`), `client/src/pages/Resources.jsx` (`ResourceForm`),
  `client/src/pages/Applications.jsx` (`handleImportFile`), `client/src/utils/validation.js`,
  `client/src/utils/passwordStrength.js`, `client/src/utils/dateUtils.js`,
  `client/src/utils/constants.js`, `client/src/api/axiosInstance.js`, and the backend validators in
  `server/src/validators/authValidators.js`, `applicationValidators.js` and `resourceValidators.js`.

- **Code0's Actual Suggestions:** Not applicable. Code0 was not used for Activity 3, and no Code0
  suggestions are recorded or invented.
- **Changes Accepted:** None. No application source code was changed.
- **Changes Rejected or Modified:** Not applicable; there are no Code0 suggestions for this activity.

**Forms reviewed — source evidence**

| Form / area | Functions and evidence | Validation, states and error handling |
|---|---|---|
| Login | `Login.jsx` `handleSubmit` L35–52; `validateLoginForm` `validation.js` L21–31 | Required email/password; email regex; errors clear on change; submit button disabled by `submitting` L129; backend errors shown in `Notice` L60. Matches backend `loginSchema` L97–101 (password minimum is 1 on login). |
| Register | `Register.jsx` `handleSubmit` L45–66; `validateRegisterForm` `validation.js` L34–61; `getPasswordStrength` `passwordStrength.js` L8–20 | Required name/email/password/confirm; min 2 name, email format, min 8 password, confirm match; strength meter; submit disabled L208. Backend additionally limits name to 100, email to 254 and password to 72 (`authValidators.js` L8–19). |
| Forgot password | `ForgotPassword.jsx` `handleSubmit` L14–37; email checks L19–25 | Trims email, required and regex checks; error shown below field; button disabled by `submitting` L81; server error in `Notice`; response is generic. Form remains enabled after success. |
| Reset password | `ResetPassword.jsx` `handleSubmit` L16–31; inputs L44–53; submit L56 | Token presence, min 8 password and confirm match checked L19–21; one global `Notice` shows all errors; submit disabled while `submitting`, but inputs remain enabled; no client max-72 check; `error` is not cleared while editing. Backend requires token 32–256, password 8–72 and confirm match (`authValidators.js` L36–45). |
| Add/Edit application | `ApplicationForm.jsx` `handleSubmit` L55–79, submit button L369; `validateApplicationForm` `validation.js` L86–172; `formValuesToPayload` L190–208; wrappers `AddApplication.jsx` and `EditApplication.jsx` | Required company/role/date; enums for job type/work mode/status; strict `YYYY-MM-DD` date; http(s) URL; follow-up time requires date and `HH:mm`; max 120 company/role/location, 100 salary, 5000 notes/description; follow-up time disabled without date; submit disabled while `submitting` L365/369; backend `fieldErrors` mapped to fields L67–75. Source URL max 500 and some other backend limits are not checked client-side. |
| Follow-up actions and notes | `ApplicationDetails.jsx` `handleReschedule` L192–214, `handleSaveNotes` L223–240; `FollowUpItem.jsx` `reschedule` L28–38, buttons L62–107 | Reschedule uses `type="date"`; empty date returns early and Apply button disabled; reschedule buttons disabled while `saving`; API errors shown in `actionError`. Notes save trims and sends `notes`; no client 5000-character limit; errors shown as one notice, not mapped to the textarea. Follow-up page Mark done button is not given a local in-flight flag. |
| Profile and settings | `Profile.jsx` `handleProfileSave` L163–182, `handlePasswordSave` L216–252, `TypedDeleteDialog` L29–82 | Name required min 2; currency select INR/USD; timezone select; current password required for local accounts; new password min 8; confirm match; password strength meter; save buttons disabled while saving; delete requires typing `DELETE`. No client max 100 name or max 72 password check (`authValidators.js` L66–67, L84–85). |
| Resumes and links | `Resources.jsx` `ResourceForm` `handleSubmit` L46–70; buttons L138–141 | Label and URL required; URL must be http(s); save/cancel disabled while `saving`; backend errors via `Notice`. No client max 80 label, max 500 URL or max 60 tag check (`resourceValidators.js` L3–26). |
| CSV import (list page) | `Applications.jsx` `handleImportFile` L188–233; buttons L250–273 | File size checked against 500 KB L196; import/export actions disabled while importing/exporting; server validates CSV columns, row count and each row through `createApplicationSchema`. |

**Confirmed findings (low severity: validation inconsistencies)**

No confirmed bug was found that blocks a valid form submission or bypasses server validation. The
following client/server mismatches are confirmed from source code. In each case the backend
rejects the value, so data is not corrupted; the user impact is an avoidable request and a
server-returned error instead of an immediate inline message.

| # | Finding | Source evidence | Severity and user impact |
|---|---|---|---|
| 1 | Register does not check max lengths for name (100), email (254) or password (72). | `validateRegisterForm` `validation.js` L34–61 vs `authValidators.js` L8–19. | **Low.** Over-limit input is submitted and rejected with HTTP 400, shown in the top notice rather than the field. |
| 2 | Application form does not check source URL max 500 characters; other max rules exist but source URL max does not. | `validateApplicationForm` `validation.js` L86–172 (URL shape only) vs `sourceUrlField` `applicationValidators.js` L19–22 (max 500). | **Low.** Long URL reaches the API and returns a validation error instead of an inline error. |
| 3 | Profile does not check max 100 name or max 72 new password; only minimum lengths are checked. | `Profile.jsx` L163–167 and L216–231 vs `authValidators.js` L66–67 and L84–85. | **Low.** Over-limit input gets a server error notice; values are not saved. |
| 4 | Resumes & Links form does not check max label 80, URL 500 or tag 60 characters. | `ResourceForm` `Resources.jsx` L46–54 vs `resourceValidators.js` L3–26. | **Low.** Long input is sent and rejected by the backend with a notice. |
| 5 | Application details notes editor has no client 5000-character check or `maxLength`; backend enforces 5000. | `handleSaveNotes` `ApplicationDetails.jsx` L223–240; textarea has no `maxLength`; `applicationValidators.js` L96. | **Low.** Notes over 5000 characters are rejected after submission; draft stays open because the error is handled. |
| 6 | Reset password does not check max 72 characters client-side; all errors use one global notice and stale errors are not cleared while typing. | `ResetPassword.jsx` L16–31 vs `authValidators.js` L38–39. | **Low.** Long passwords and field-specific errors require a server round trip; less clear field feedback. |

**Potential improvements (not confirmed bugs)**

1. Disable pipeline status buttons while `savingStatus` is true, using the existing
   `ApplicationDetails.jsx` `changeStatus` L141–167 and buttons at L344/L367. The request ID guard
   protects client display order, but overlapping clicks can still send multiple PATCH requests.
2. Add `maxLength` attributes and matching max rules in client validators, and map backend
   `fieldErrors` in Profile, Resources and ApplicationDetails the way `ApplicationForm` does at
   L67–75.
3. Give Reset Password and Forgot Password inline field errors, clear errors on edit, disable the
   inputs during submission, and use shared validation helpers matching `authValidators.js`.
4. Give the Follow-ups "Mark done" action an in-flight disabled state. `FollowUpItem.jsx` L62–63
   uses `saving`, but only `reschedule` sets that state; `onMarkDone` is owned by `FollowUps.jsx`
   L83–93 and has no local busy flag.
5. Add the missing client tests listed under Activity 5 (Profile, Resources, Forgot Password and
   Follow-ups). The Activity 4 timezone regression test was added later.

- **Independent Verification:** Read-only inspection of frontend forms, shared client validation
  helpers, API error handling and backend Zod schemas. No source file was modified to improve the
  review.
- **Commands or Tests Executed:** Source search and file reads only during this activity. Existing
  form tests were inspected, not executed separately here. Activity 5 ran the real project test
  suites; see its exact results below. No browser interaction or manual form submission was
  performed for Activity 3.
- **Actual Result:** Review complete. No confirmed high/medium severity form bug and no confirmed
  form-submission failure was found. Six low-severity client/server length-validation gaps and
  several UX/test improvements are recorded with source evidence. No application source files
  were changed.
- **Screenshots or Evidence:** No screenshots were captured for this activity. Evidence is the
  file paths, functions and line numbers above. Code0 usage is not claimed.

---

## Activity 4 — Real Bug Investigation (Antigravity-assisted; not Code0)

> **Tool used:** Antigravity (coding agent), **not Code0**. Code0/OpenRouter free-model quota was
> exhausted before the submission deadline. No Code0 prompt, response or screenshot is claimed
> for this activity.
>
> **Task used:** Investigate the actual project for reproducible defects in authentication and
> session handling, application CRUD, search/filter/sort/pagination, dashboard calculations,
> follow-up handling, CSV import/export, calendar/ICS, user data isolation, and error/edge cases.
> For each real issue, record expected vs actual behaviour, source file/function, a safe
> reproduction, exact command/output, root cause and a minimal proposed fix. Do not invent a bug,
> do not alter user data, and show the proposed fix before changing application source code.

- **Activity Number:** 4
- **Activity Name:** Real Bug Investigation
- **Date:** December 22, 2026
- **Project Files Reviewed:** `client/src/pages/Applications.jsx`,
  `client/src/components/applications/ApplicationRow.jsx`, `client/src/utils/dateUtils.js`,
  `client/src/pages/Dashboard.jsx`, `client/src/pages/FollowUps.jsx`,
  `client/src/pages/ApplicationDetails.jsx`, `client/src/pages/Calendar.jsx`,
  `server/src/services/applicationService.js`, `server/src/services/dashboardService.js`,
  `server/src/services/authService.js`, `server/src/controllers/authController.js`,
  `server/src/utils/csv.js`, `server/src/utils/ics.js`,
  `server/src/middleware/authMiddleware.js`, and the existing server/client test files listed in
  Activity 5.
- **Code0's Actual Suggestions:** Not applicable. Code0 was not used for Activity 4, and no Code0
  suggestions are recorded or invented. No controlled bug was injected; one real issue was found
  in the existing code.
- **Changes Accepted:** The minimal timezone fix was approved and applied in
  `client/src/pages/Applications.jsx`; a regression test was added in
  `client/src/pages/Applications.test.jsx`. No other application source files were changed.
- **Changes Rejected or Modified:** Not applicable; there are no Code0 suggestions for this activity.

### Confirmed bug — My Applications shows follow-up state in UTC instead of the user's timezone (fixed)

- **Status:** **Fixed** in `client/src/pages/Applications.jsx`; regression test added and passing.
- **Expected behaviour:** Follow-up states (overdue, due today, upcoming) should use the user's
  saved profile timezone, falling back to the browser timezone, consistently on every page.
  `Dashboard.jsx` does this at L43 and sends `tz` at L59; `FollowUps.jsx` does this at L38/L61;
  `ApplicationDetails.jsx` uses `user?.timezone || getBrowserTimezone()` at L60. `ApplicationRow`
  already accepts a `timeZone` prop and passes it to `getFollowUpState`
  (`ApplicationRow.jsx` L13–15, displayed at L55–60).
- **Actual behaviour (before fix):** `Applications.jsx` rendered `<ApplicationRow>` with `key`,
  `application`, `listSearch` and `onDelete`, but **did not pass `timeZone`**. The component
  received `undefined`, and `getFollowUpState(application.followUpDate, undefined)` called
  `todayInTimezone(undefined)`. `todayInTimezone` returns `todayUTC()` when no timezone is given
  (`client/src/utils/dateUtils.js` L14–16), so the My Applications list compared follow-up dates in
  UTC. On a UTC+5:30 machine, a follow-up could be labelled "today" on the Dashboard, Follow-ups
  page and Details page but "upcoming" (or "today" instead of "overdue") in My Applications near
  the day boundary.
- **Source locations (current after fix):**
  - `client/src/pages/Applications.jsx`: `useAuth` import L4, `getBrowserTimezone` import L30,
    `Applications` reads user/timezone at L59–60, and passes `timeZone` to `<ApplicationRow>` at
    L381–386.
  - `client/src/components/applications/ApplicationRow.jsx`, `ApplicationRow`, L13–15 and L55–60.
  - `client/src/utils/dateUtils.js`, `todayInTimezone` L14–28, `getFollowUpState` L107–116.
- **Safe reproduction:** A temporary Node script outside the project created a fixed clock at
  `2026-12-22T20:00:00.000Z` and imported `client/src/utils/dateUtils.js`. It did not connect to
  MongoDB or touch user data and was deleted after the run.

  Script (`C:/Users/Chinmay/AppData/Local/Temp/applyflow-repro-timezone.mjs`, temporary):

  ```js
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super('2026-12-22T20:00:00.000Z');
      else super(...args);
    }
    static now() { return new RealDate('2026-12-22T20:00:00.000Z').getTime(); }
  }
  globalThis.Date = FakeDate;
  const { getFollowUpState, todayInTimezone } = await import(
    'file:///C:/Users/Chinmay/DESKTOP/ApplyFlow/client/src/utils/dateUtils.js'
  );
  const followUpDate = '2026-12-23T00:00:00.000Z';
  console.log('UTC today:', todayInTimezone('UTC'));
  console.log('Asia/Kolkata today:', todayInTimezone('Asia/Kolkata'));
  console.log('State with profile timezone Asia/Kolkata:', getFollowUpState(followUpDate, 'Asia/Kolkata'));
  console.log('State with undefined timezone (Applications page does not pass timeZone to ApplicationRow):', getFollowUpState(followUpDate, undefined));
  ```

  Command: `node "C:/Users/Chinmay/AppData/Local/Temp/applyflow-repro-timezone.mjs"`

  Actual output:

  ```text
  UTC today: 2026-12-22
  Asia/Kolkata today: 2026-12-23
  State with profile timezone Asia/Kolkata: today
  State with undefined timezone (Applications page does not pass timeZone to ApplicationRow): upcoming
  ```

- **Root cause:** The `timeZone` prop on `ApplicationRow` is optional and has no fallback, and
  `Applications` did not read the authenticated user's timezone or the browser timezone or pass it
  down. The row therefore fell into the UTC fallback in `todayInTimezone`.
- **Minimal fix implemented:** In `client/src/pages/Applications.jsx`, read the user's saved
  timezone with browser fallback and pass it to every row:

  ```diff
  + import { useAuth } from '../context/AuthContext.jsx';
  + import { getBrowserTimezone } from '../utils/timezones.js';
  ...
  + const { user } = useAuth();
  + const timeZone = user?.timezone || getBrowserTimezone();
  ...
    <ApplicationRow
      key={application._id}
      application={application}
      listSearch={location.search}
  +   timeZone={timeZone}
      onDelete={() => setDeleteTarget(application)}
    />
  ```

- **Regression test added:** `client/src/pages/__tests__/Applications.test.jsx` test
  `shows follow-up state in the profile timezone at the UTC day boundary` (L207). It mocks
  `useAuth` with `Asia/Kolkata` (L22), fixes the clock at `2026-12-22T20:00:00.000Z` and renders a
  follow-up for `2026-12-23T00:00:00.000Z`. It asserts the row shows `Due today` and not
  `Upcoming`. This fails before the fix (the temporary script above showed the UTC fallback gives
  `upcoming`) and passes after the fix. Exact focused result:
  `npm run test:client -- src/pages/__tests__/Applications.test.jsx` -> **1 test file passed,
  9 tests passed, 0 failed**, 4.01s, exit code 0.

- **Severity and user impact:** **Low–medium.** This is a display/state-label bug only; it does not
  change stored data, bypass ownership checks or affect security. It can make a due follow-up look
  upcoming, or an overdue follow-up look due today, in the main list when the local date differs
  from UTC.
- **Other areas inspected:** Authentication/session handling, CRUD and ownership filters, search/
  filter/sort/pagination, dashboard aggregations, follow-up filters, CSV parsing/export/import,
  ICS generation and error handling were reviewed in source. No other confirmed reproducible defect
  was found in this pass. Project checks were re-run after the fix under Activity 5; all passed.
- **Commands or Tests Executed:** The temporary reproduction script above, the focused regression
  test command above, and the full lint/test/build/E2E commands recorded under Activity 5. No
  destructive commands were used and no real database records were changed.
- **Actual Result:** One genuine defect was confirmed, reproduced, fixed and covered by a
  regression test. The fix is limited to `client/src/pages/Applications.jsx`; the test is in
  `client/src/pages/Applications.test.jsx`. After the fix: server 69/69, client 46/46, E2E 2/2,
  lint clean and production build successful. Final pre-submission checks repeated all five and
  passed. No other application source files were changed.
- **Screenshots or Evidence:** No screenshots were captured. Evidence is the exact temporary script,
  reproduction output, regression test, command results and source references above. Code0 usage
  is not claimed.

---

## Activity 5 — Testing and Code Review (Antigravity-assisted; not Code0)

> **Tool used:** Antigravity (coding agent), **not Code0**. Code0/OpenRouter free-model quota was
> exhausted before the submission deadline. No Code0 prompt, response or screenshot is claimed
> for this activity.
>
> **Task used:** Inspect package scripts, project instructions, test setup and existing tests;
> run the appropriate project checks using safe test databases; record the exact command, actual
> result, passed/failed tests, errors/warnings, missing coverage and submission risks. Do not use
> the real application database for destructive tests and do not claim tests ran without executing
> them.

- **Activity Number:** 5
- **Activity Name:** Testing and Code Review
- **Date:** December 22, 2026
- **Project Files Reviewed:** root `package.json`, `server/package.json`, `client/package.json`,
  `server/vitest.config.js`, `client/vite.config.js`, `playwright.config.js`, `e2e/applyflow.spec.js`,
  `e2e/globalTeardown.js`, `server/src/config/testEnv.js`, `server/tests/setup.js` and all 10
  server test files; all 9 client test files under `client/src`; `docs/TESTING.md`.
- **Code0's Actual Suggestions:** Not applicable. Code0 was not used for Activity 5; no Code0
  review suggestions are claimed.
- **Changes Accepted:** None during Activity 5 itself. The Activity 4 timezone fix and regression
  test were already applied when this suite was run; no additional source files were changed here.
- **Changes Rejected or Modified:** Not applicable; there are no Code0 suggestions for this activity.

**Final pre-submission checks executed on December 22, 2026 after the Activity 4 fix** (all five
scripts exist in `package.json`):

| Exact command | Actual result | Exit code |
|---|---|---|
| `npm run lint` | Server ESLint and client ESLint both completed with no errors and no warnings. | 0 |
| `npm run test:server` | **10 test files passed; 69 tests passed; 0 failed.** Duration 35.36s. | 0 |
| `npm run test:client` | **9 test files passed; 46 tests passed; 0 failed.** Duration 10.10s. React Router v7 future-flag warnings appeared in stderr for several tests; no test failure. | 0 |
| `npm run test:e2e` | **2 tests passed; 0 failed.** `e2e/applyflow.spec.js:25` "register, add, edit, follow-up, calendar, CSV and delete" (9.3s) and `e2e/applyflow.spec.js:208` "new workspace tabs refresh and navigate without overflow" (7.9s); total 28.4s. | 0 |
| `npm run build` | Vite 6.4.6 built successfully; 559 modules transformed; built in 3.99s. Entry chunk 255.06 kB / 84.99 kB gzip; charts chunk 398.78 kB / 109.53 kB gzip. | 0 |

**Test-safety evidence**

- `server/tests/setup.js` imports `server/src/config/testEnv.js` first. `testEnv.js` forces
  `NODE_ENV=test` and rewrites the database name to `applyflow_test`; `setup.js` clears collections
  before each test and calls `dropDatabase()` in `afterAll`.
- `playwright.config.js` starts its own API on port 5001, its own Vite server on port 5174 and uses
  the separate database `mongodb://127.0.0.1:27017/applyflow_e2e`; `e2e/globalTeardown.js` handles
  cleanup. The real `applyflow` database was not used by these commands.
- Tests were not run against the user's real account or real application data. No database dump,
  reset or destructive command was run on the real database.

**Errors and warnings**

- No lint errors, test failures or build errors occurred.
- Client tests printed React Router future-flag warnings (`v7_startTransition` and
  `v7_relativeSplatPath`) from `react-router-dom` v6; these are warnings, not failures.
- No other runtime errors appeared in the executed command output.

**Existing coverage**

- Server (69 tests): authentication/session revocation, profile/password/account deletion,
  application CRUD/ownership/validation/search/filter/sort/pagination/follow-ups, CSV export/import
  and parser, calendar/ICS, dashboard summary, resources, health/startup errors and rate-limit store.
- Client (46 tests): Login, Register, Reset Password, Applications list/import/export, Application
  Details, ApplicationForm validation and submission state, the new Applications timezone
  regression test, common components, protected routes and route smoke/navigation tests.
- E2E (2 tests): main register/add/edit/follow-up/calendar/CSV/delete flow, plus workspace-tab
  navigation, refresh, overflow and mobile drawer check.

**Missing test coverage (recorded, not added)**

- No client tests for Forgot Password, Profile/settings forms (profile update, password change,
  delete dialog), Resources/Resume & Links forms, FollowUps page/FollowUpItem actions, or the
  AddApplication/EditApplication wrappers.
- No client tests for maximum-length validation gaps listed under Activity 3 (register max lengths,
  source URL max, profile max lengths, resource max lengths, notes max, reset-password max) or
  duplicate-click/in-flight states.
- The Activity 4 timezone boundary case is now covered by the new Applications regression test.
  A browser-level test for the browser-timezone fallback when the profile timezone is empty is
  still not present.
- Server tests do not exercise the runtime rate-limiter middleware because rate limiting is skipped
  in `NODE_ENV=test`; the MongoDB store is unit-tested. Playwright covers two primary flows and uses
  installed Chrome locally, not CI; error paths and multi-user isolation are covered by API/unit
  tests rather than E2E.

**Submission risks / notes**

- The Activity 4 timezone display bug is fixed and covered by a regression test; no known open bug
  from this investigation remains in the delivered code.
- Activities 3–5 are Antigravity-assisted, not Code0, because the Code0/OpenRouter free-model quota
  was exhausted. This must be explained honestly; no Code0 evidence was fabricated.
- All five existing project checks passed. No requested check could not be run. No screenshots were
  captured for this activity; exact commands and outputs are recorded above.
- Documentation and fix edits remain uncommitted and unpushed, as requested. `npm run build`
  regenerated the gitignored `client/dist` output only.
- Final repository hygiene check found no tracked `.env` files, database dumps, logs or build
  artifacts. `server/.env` exists locally with required keys and is ignored by `.gitignore`; its
  secret values were not printed. Only placeholder `.env.example` files and tracked source/docs are
  visible to Git. No secrets or sensitive files could be exposed by a normal commit.

- **Independent Verification:** Commands were run in the project workspace with the existing test
  setup and safe test databases; outputs were inspected directly.
- **Commands or Tests Executed:** The five exact commands in the table above; no `npm test` root
  aggregate was run separately because `test:server` and `test:client` were both run individually.
- **Actual Result:** All five checks passed with exit code 0 after the Activity 4 fix: lint clean,
  server 69/69, client 46/46, E2E 2/2, production build successful. Missing coverage is recorded
  above; the timezone bug is fixed and covered.
- **Screenshots or Evidence:** No screenshots were captured. Evidence is the exact command names,
  pass/fail counts, durations, build sizes and warnings recorded in this section.

---

## Final summary (fill in after all activities)

| # | Activity | Date | Suggestions accepted | Verified result |
|---|---|---|---|---|
| 1 | Architecture Review | December 22, 2026 | None implemented yet | Findings 1–3 confirmed by Antigravity source-code cross-check; no source files changed |
| 2 | Backend API Review | December 22, 2026 | None implemented yet | Antigravity cross-check complete; 4 contradictions resolved; no source files changed |
| 3 | React Form Validation | December 22, 2026 | None implemented (Antigravity review; no Code0) | No confirmed form-submission failure; six low-severity client/server validation gaps and missing tests recorded; no source files changed |
| 4 | Real Bug Investigation | December 22, 2026 | Timezone fix implemented (Antigravity; no Code0) | Timezone bug reproduced, fixed in `Applications.jsx`, and covered by a regression test; server 69/69, client 46/46, E2E 2/2, lint and build passed |
| 5 | Testing and Code Review | December 22, 2026 | None implemented (Antigravity; no Code0) | `npm run lint` clean; `test:server` 69 passed; `test:client` 46 passed (React Router warnings); `test:e2e` 2 passed; `build` passed; all checks ran after the Activity 4 fix |

Activities 1–2 were genuine Code0 activities. Activities 3–5 were completed by Antigravity because
the Code0/OpenRouter free-model quota was exhausted; the "Code0 Usage Activities" section of
`README.md` was updated with this distinction and the actual results above.
