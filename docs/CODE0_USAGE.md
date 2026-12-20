# ApplyFlow — Code0 Usage Report (Template)

> **STATUS: PENDING USER EXECUTION**
>
> All five mandatory Code0 activities below are **pending user execution**.
> Code0 was **not** used by the coding agent that built this project. Development work
> (Antigravity / coding agent) does not count as Code0 usage.
>
> **Do not submit this file as-is.** Perform each activity yourself in VS Code with the
> [Code0 extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0), then
> replace every `PENDING USER EXECUTION` value with what actually happened, using your own
> outputs, commands and screenshots. Do not invent suggestions, results or evidence.

## Status summary

| # | Activity | Timing | Status |
|---|---|---|---|
| 1 | Architecture Review | Backend and frontend structure created | PENDING USER EXECUTION |
| 2 | Backend API Review | Application CRUD APIs implemented | PENDING USER EXECUTION |
| 3 | React Form Validation | Add/Edit Application form implemented | PENDING USER EXECUTION |
| 4 | Real Bug Investigation | After frontend and backend integration | PENDING USER EXECUTION |
| 5 | Testing and Code Review | After major features completed | PENDING USER EXECUTION |

## How to complete each activity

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
- **Date:** PENDING USER EXECUTION
- **Project Files Reviewed:** PENDING USER EXECUTION

  Suggested starting points (actual paths in this repository):
  - `server/src/app.js`, `server/src/server.js`
  - `server/src/models/User.js`, `server/src/models/Application.js`
  - `server/src/routes/authRoutes.js`, `applicationRoutes.js`, `dashboardRoutes.js`
  - `server/src/controllers/authController.js`, `applicationController.js`, `dashboardController.js`
  - `server/src/middleware/authMiddleware.js`, `validate.js`, `errorMiddleware.js`, `rateLimiter.js`
  - `server/src/services/authService.js`, `applicationService.js`, `dashboardService.js`
  - `client/src/App.jsx`, `client/src/context/AuthContext.jsx`, `client/src/routes/ProtectedRoute.jsx`
  - `client/src/api/axiosInstance.js`

- **Prepared prompt from the assessment brief** (send this to Code0, then record the date):

  > Review the current MERN project architecture. Inspect the frontend, backend, MongoDB models, routes, controllers, and middleware. Identify architectural problems, unnecessary complexity, missing separation of concerns, and possible security issues. Suggest improvements without changing files automatically.

- **Code0's Actual Suggestions:** PENDING USER EXECUTION
- **Changes Accepted:** PENDING USER EXECUTION
- **Changes Rejected or Modified:** PENDING USER EXECUTION
- **Independent Verification:** PENDING USER EXECUTION

  Independent checks you can perform (record what you actually did):
  - Folder structure and route/controller/service separation
  - Mongoose relationships (`Application.user` references `User`)
  - Authentication middleware and ownership filters (`user: req.user._id`)
  - Any Code0 suggestion you accepted: run `npm run lint`, `npm test`, and/or a manual check

- **Commands or Tests Executed:** PENDING USER EXECUTION
- **Actual Result:** PENDING USER EXECUTION
- **Screenshots or Evidence:** PENDING USER EXECUTION

---

## Activity 2 — Backend API Review

- **Activity Number:** 2
- **Activity Name:** Backend API Review
- **Date:** PENDING USER EXECUTION
- **Project Files Reviewed:** PENDING USER EXECUTION

  Suggested starting points:
  - `server/src/routes/applicationRoutes.js`
  - `server/src/controllers/applicationController.js`
  - `server/src/services/applicationService.js`
  - `server/src/validators/applicationValidators.js`
  - `server/src/middleware/authMiddleware.js`, `validate.js`, `errorMiddleware.js`
  - `server/tests/applications.test.js`

- **Prepared prompt from the assessment brief:**

  > Review the application CRUD APIs in this project. Inspect the Express routes, controllers, Mongoose queries, request validation, HTTP status codes, and error handling. Check whether users can access or modify other users' application records. Identify bugs and suggest specific corrections.

- **Code0's Actual Suggestions:** PENDING USER EXECUTION
- **Changes Accepted:** PENDING USER EXECUTION
- **Changes Rejected or Modified:** PENDING USER EXECUTION
- **Independent Verification:** PENDING USER EXECUTION

  Independent checks you can perform (record actual results):
  - `npm run test:server` (CRUD, validation, ownership tests)
  - Manual API checks with curl or an API client: create, read, update, delete
  - Invalid input (invalid id, invalid status, missing fields, invalid date, invalid URL)
  - Ownership: log in as user B and request user A's application id (expected 404)

- **Commands or Tests Executed:** PENDING USER EXECUTION
- **Actual Result:** PENDING USER EXECUTION
- **Screenshots or Evidence:** PENDING USER EXECUTION

---

## Activity 3 — React Form Validation

- **Activity Number:** 3
- **Activity Name:** React Form Validation
- **Date:** PENDING USER EXECUTION
- **Project Files Reviewed:** PENDING USER EXECUTION

  Suggested starting points:
  - `client/src/components/applications/ApplicationForm.jsx`
  - `client/src/utils/validation.js`
  - `client/src/pages/AddApplication.jsx`, `client/src/pages/EditApplication.jsx`
  - `client/src/components/applications/__tests__/ApplicationForm.test.jsx`

- **Prepared prompt from the assessment brief:**

  > Review the React Add/Edit Application form. Check required field validation, URL validation, date validation, controlled inputs, error messages, submission state, and backend error handling. Suggest improvements to make the form reliable and user-friendly.

- **Code0's Actual Suggestions:** PENDING USER EXECUTION
- **Changes Accepted:** PENDING USER EXECUTION
- **Changes Rejected or Modified:** PENDING USER EXECUTION
- **Independent Verification:** PENDING USER EXECUTION

  Independent checks you can perform in the running app (record actual results):
  - Submit the empty form → required field messages, no request sent
  - Enter an invalid source URL (e.g. `not-a-url`, `javascript:alert(1)`) → URL error message
  - Clear the application date → date required / invalid date feedback
  - Fill valid data and submit → application created/updated, success notice
  - Force a backend error (e.g. stop the backend or submit an invalid status through API tools) → error message shown
  - `npm run test:client` for the form tests

- **Commands or Tests Executed:** PENDING USER EXECUTION
- **Actual Result:** PENDING USER EXECUTION
- **Screenshots or Evidence:** PENDING USER EXECUTION

---

## Activity 4 — Real Bug Investigation

- **Activity Number:** 4
- **Activity Name:** Real Bug Investigation
- **Date:** PENDING USER EXECUTION
- **Project Files Reviewed:** PENDING USER EXECUTION

  Suggested starting points depend on the reproduced bug. For a pagination bug:
  `server/src/services/applicationService.js` (`listApplications`) and `server/tests/applications.test.js`.

- **Prepared prompt from the assessment brief** (replace the placeholder with the actual bug and reproduction steps before sending):

  > Investigate this reproducible issue in my ApplyFlow MERN application: [INSERT ACTUAL BUG AND STEPS TO REPRODUCE]. Inspect the relevant React component, API request, Express controller, and MongoDB operation. Identify the root cause and suggest the smallest appropriate fix. Explain why the issue occurs.

- **Current bug status in the delivered project:** No known open bug remains after the
  integration fixes listed in `docs/TESTING.md` (CORS origin allow-list, mobile dashboard
  overflow, chart axis labels, stat card grid). The brief allows a controlled test failure when
  no bug occurs naturally.

- **Option A — a real bug you discover yourself:** follow the actual reproduction steps and
  record them. Do not change the project to create a bug unless you clearly document it as a
  controlled exercise.

- **Option B — controlled test failure (must be clearly documented as a test/debugging exercise):**
  1. Make a single temporary change in `server/src/services/applicationService.js`:
     in `listApplications`, change `const skip = (page - 1) * limit;` to `const skip = page * limit;`.
  2. Reproduce: run `npm run test:server`. The test `Applications search, filter, sort and
     pagination > paginates results and reports pagination metadata` fails because page 1 now
     skips the first page and page 2 returns no items.
     In the UI, page 2 of My Applications would also appear empty when more than 8 applications exist.
  3. Send the Code0 prompt with this bug: for example "When I open page 2 of My Applications the
     list is empty even though there are more than 8 applications. Steps: create 9 applications,
     open My Applications, click Next. Expected: items 9+ are shown. Actual: empty page."
  4. Apply the smallest fix Code0 suggests, re-run `npm run test:server`, and confirm all tests
     pass. Confirm the temporary change is fully reverted/restored.
  5. Clearly mark in this report: "Controlled test failure created for the Code0 debugging exercise."

- **Code0's Actual Suggestions:** PENDING USER EXECUTION
- **Changes Accepted:** PENDING USER EXECUTION
- **Changes Rejected or Modified:** PENDING USER EXECUTION
- **Independent Verification:** PENDING USER EXECUTION
- **Commands or Tests Executed:** PENDING USER EXECUTION
- **Actual Result:** PENDING USER EXECUTION
- **Screenshots or Evidence:** PENDING USER EXECUTION

---

## Activity 5 — Testing and Code Review

- **Activity Number:** 5
- **Activity Name:** Testing and Code Review
- **Date:** PENDING USER EXECUTION
- **Project Files Reviewed:** PENDING USER EXECUTION

  Suggested starting points:
  - `server/tests/auth.test.js`, `applications.test.js`, `dashboard.test.js`, `health.test.js`, `setup.js`, `helpers.js`
  - `client/src/pages/__tests__/Login.test.jsx`, `Register.test.jsx`, `Applications.test.jsx`
  - `client/src/components/applications/__tests__/ApplicationForm.test.jsx`
  - `client/src/components/common/__tests__/CommonComponents.test.jsx`
  - `client/src/routes/ProtectedRoute.test.jsx`
  - `server/vitest.config.js`, `client/vite.config.js` (test section), `docs/TESTING.md`

- **Prepared prompt from the assessment brief:**

  > Review the existing tests for ApplyFlow. Identify missing test cases for authentication, application CRUD, validation, error handling, and user ownership restrictions. Suggest additional meaningful test cases. Do not claim tests pass without execution.

- **Code0's Actual Suggestions:** PENDING USER EXECUTION
- **Changes Accepted:** PENDING USER EXECUTION
- **Changes Rejected or Modified:** PENDING USER EXECUTION
- **Independent Verification:** PENDING USER EXECUTION

  Independent checks you can perform (record actual results):
  - Any test cases you add based on Code0's suggestions
  - `npm test` (both suites) after changes
  - Record the real pass/fail counts and any failed tests and fixes

- **Commands or Tests Executed:** PENDING USER EXECUTION
- **Actual Result:** PENDING USER EXECUTION
- **Screenshots or Evidence:** PENDING USER EXECUTION

---

## Final summary (fill in after all activities)

| # | Activity | Date | Suggestions accepted | Verified result |
|---|---|---|---|---|
| 1 | Architecture Review | PENDING USER EXECUTION | PENDING USER EXECUTION | PENDING USER EXECUTION |
| 2 | Backend API Review | PENDING USER EXECUTION | PENDING USER EXECUTION | PENDING USER EXECUTION |
| 3 | React Form Validation | PENDING USER EXECUTION | PENDING USER EXECUTION | PENDING USER EXECUTION |
| 4 | Real Bug Investigation | PENDING USER EXECUTION | PENDING USER EXECUTION | PENDING USER EXECUTION |
| 5 | Testing and Code Review | PENDING USER EXECUTION | PENDING USER EXECUTION | PENDING USER EXECUTION |

When this table is complete with real evidence, copy a short factual summary into the
"Code0 Usage Activities" section of `README.md`.
