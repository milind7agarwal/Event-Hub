# Test Report — EventHub Event Ticket Booking System

## Summary

- **Test Runner**: Vitest `v3.2.7` with `@vitest/coverage-v8` & Supertest `v7.0.0`
- **Database**: Isolated file-backed SQLite databases (`better-sqlite3`, temporary file per test run)
- **Test Suites**: **4 passed (4)**
- **Test Cases**: **35 passed (35)** (`0` failed, `0` skipped)
- **Overall Coverage**:
  - **Statements**: `96.12%`
  - **Branches**: `89.76%`
  - **Functions**: `98.8%`
  - **Lines**: `96.12%`

---

## Test Suites Breakdown

| Test File | Tests | Duration | Focus Areas |
| --- | ---: | ---: | --- |
| `tests/auth.test.ts` | 9 | 1334ms | Registration, bcrypt hashing, duplicate email `409`, payload validation `400`, role escalation prevention, login, invalid credentials `401`, JWT claims |
| `tests/events.test.ts` | 11 | 195ms | Protected routes `401`, admin RBAC `403`, event creation `201`, unique `eventCode` enforcement `409`, negative price/seats `400`, upcoming-only sorting, search (`name`, `venue`, `category`, price & date range), update/delete |
| `tests/bookings.test.ts` | 10 | 220ms | Atomic booking & seat decrement, price snapshot at booking time, whole-number `>= 1` ticket validation, insufficient seats rejection, past-event rejection, admin `add-seats`, user-scoped `GET /api/bookings/me`, owner-only cancellation, seat restoration, double-cancellation rejection, started-event cancellation rejection |
| `tests/edgeCases.test.ts` | 5 | 120ms | `/api/health`, malformed/missing JWT tokens, invalid route IDs & query parameters, `q` search, `includePast=true` admin flag, missing resource `404`s |

---

## V8 Code Coverage Report

```text
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   96.12 |    89.76 |    98.8 |   96.12 |
 src               |     100 |      100 |     100 |     100 |
  app.ts           |     100 |      100 |     100 |     100 |
 src/controllers   |    97.9 |    94.91 |     100 |    97.9 |
  authController   |     100 |      100 |     100 |     100 |
  bookingController|   96.29 |       90 |     100 |   96.29 | 53-54
  eventController  |   98.01 |    95.12 |     100 |   98.01 | 70-71
 src/db            |   86.66 |       50 |     100 |   86.66 |
  database.ts      |   86.66 |       50 |     100 |   86.66 | 13-14
 src/errors        |     100 |      100 |     100 |     100 |
  AppError.ts      |     100 |      100 |     100 |     100 |
 src/middleware    |   82.69 |    78.94 |     100 |   82.69 |
  authMiddleware   |   81.25 |    83.33 |     100 |   81.25 | 27-29,45-47
  errorHandler.ts  |      85 |    71.42 |     100 |      85 | 25-27
 src/repositories  |    96.6 |     86.2 |   96.29 |    96.6 |
  bookingRepository|   96.42 |     90.9 |     100 |   96.42 | 119-120
  eventRepository  |    98.8 |     82.5 |     100 |    98.8 | 187-188
  userRepository   |   88.09 |      100 |   83.33 |   88.09 | 52-57
 src/routes        |     100 |      100 |     100 |     100 |
  authRoutes.ts    |     100 |      100 |     100 |     100 |
  bookingRoutes.ts |     100 |      100 |     100 |     100 |
  eventRoutes.ts   |     100 |      100 |     100 |     100 |
 src/services      |   95.58 |       90 |     100 |   95.58 |
  authService.ts   |     100 |     87.5 |     100 |     100 | 32,53
  bookingService   |   89.74 |    85.18 |     100 |   89.74 | 54-55,85-86,94-95
  eventService.ts  |     100 |      100 |     100 |     100 |
 src/utils         |     100 |      100 |     100 |     100 |
  validation.ts    |     100 |      100 |     100 |     100 |
```

---

## Frontend Build & Live Browser E2E Verification

- **Frontend Build (`npm run build`)**: `tsc -b && vite build` passed with `0` TypeScript or bundling errors (`dist/assets/index-*.js` built in `1.58s`).
- **Live Browser Verification**: Tested end-to-end against running backend (`http://localhost:4001`) and frontend (`http://localhost:5173`) across 46 network requests (`0` console errors, `0` HTTP `>= 400` failures), verifying Auth login, Event Dashboard, Sold Out button state, Category filtering, Booking modal & seat decrement, My Bookings & cancellation seat restoration, and Admin Console seat addition.
