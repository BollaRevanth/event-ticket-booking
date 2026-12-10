# Project Rules: Event Ticket Booking System

## Tech Stack (STRICT — DO NOT CHANGE)
- **Backend:** Node.js + Express in plain JavaScript (CommonJS: `require` / `module.exports`). NO TypeScript. NO Prisma.
- **Database:** PostgreSQL using `pg` (`pg.Pool`) with parameterized SQL queries and explicit transactions (`BEGIN` / `COMMIT` / `ROLLBACK`). NO in-memory database. NO Redis.
- **Validation:** `zod` schemas in `backend/src/validators/` + a reusable `validate` middleware for request bodies and query params.
- **Backend Testing:** Jest + Supertest running against a real PostgreSQL test database (`event_booking_test`).
- **Frontend:** React + Vite + Tailwind CSS in plain JavaScript (`.jsx`, NO TypeScript), `react-router-dom`, `axios`, plus Vitest + React Testing Library.

## Clean Architecture & SOLID Principles
- Strictly separate `backend/src/` into:
  - `config/` (env validation & constants)
  - `db/` (`pool.js`, `schema.sql`, `seed.js`)
  - `routes/` (HTTP routing only; register `/search` BEFORE `/:id`)
  - `validators/` (Zod schemas)
  - `middleware/` (`authMiddleware.js`, `validate.js`, `rateLimiter.js`, `errorHandler.js`)
  - `controllers/` (HTTP request/response parsing only; NO SQL here)
  - `services/` (all business rules & transaction orchestration)
  - `repositories/` (parameterized SQL queries only)
  - `utils/` (`AppError.js`, `asyncHandler.js`)

## Authentication, Security & Error Handling
- **Cookie + Bearer JWT:** Use `cookie-parser`. On `POST /api/auth/login`, set an `HttpOnly`, `SameSite=Lax` cookie (`secure: true` in production) containing the JWT **AND** return `{ token, user }` in JSON. `authenticate` middleware must accept **either** `req.cookies.token` **or** `Authorization: Bearer <token>`. Also implement `GET /api/auth/me` and `POST /api/auth/logout`.
- **Role Security:** `POST /api/auth/register` always creates role `'USER'` (ignore any client-supplied role). Admin routes use `authenticate` + `requireAdmin`.
- **Global Error Handler:** Use a custom `AppError(message, statusCode)` class, a 404 catch-all handler, and one centralized Express error handler (`middleware/errorHandler.js`) returning consistent `{ error: "..." }` JSON. Map PostgreSQL codes (`23505` -> 409, `22P02` -> 400, `23503` -> 400), JWT errors -> 401, and malformed JSON -> 400. Never leak stack traces in production.
- **Hardening:** Add `helmet`, `cors({ origin: process.env.FRONTEND_URL, credentials: true })`, `express.json({ limit: '10kb' })`, `express-rate-limit` on `/api/auth/*` (disabled when `NODE_ENV === 'test'`), fail-fast startup env validation (`DATABASE_URL`, `JWT_SECRET`), and graceful `SIGTERM`/`SIGINT` pool shutdown.
- **No Browser Token Storage:** NEVER store the JWT in `localStorage` or `sessionStorage` and do NOT read `res.data.token` in React. Rely strictly on the `HttpOnly` cookie (`withCredentials: true`) and restore auth state on reload via `GET /api/auth/me`.

## Database & Domain Integrity
- **Indexes in `schema.sql`:**
  - `CREATE UNIQUE INDEX idx_events_code_lower ON events (LOWER(event_code));`
  - `CREATE INDEX idx_events_event_date ON events (event_date);`
  - `CREATE INDEX idx_events_category_date ON events (category, event_date);`
  - `CREATE INDEX idx_events_ticket_price ON events (ticket_price);`
  - `CREATE INDEX idx_bookings_user_booked_at ON bookings (user_id, booked_at DESC);`
  - `CREATE INDEX idx_bookings_event_id ON bookings (event_id);`
- **Event Code:** Normalize with `trim().toUpperCase()` in the service layer; enforce uniqueness on both create and update (allowing an event to keep its own code on update).
- **Safe Event Deletion:** Use `ON DELETE RESTRICT` on `bookings.event_id`. Reject `DELETE /api/events/:id` with `409 Conflict` if confirmed bookings exist.
- **Time & Money Accuracy:** Store dates as `TIMESTAMPTZ` (UTC) and evaluate past-event rules using PostgreSQL `NOW()` (not JS `new Date()`). Calculate `total_price = ticket_price * $1` directly in PostgreSQL using `NUMERIC(10,2)` to avoid JS floating-point errors.
- **Concurrency Safety:** Perform booking and cancellation inside PostgreSQL transactions using atomic updates (`WHERE id = $2 AND seats_available >= $1 RETURNING *`).

## Frontend UX Standards
- Axios client uses `withCredentials: true` and `baseURL: import.meta.env.VITE_API_URL || '/api'` (with Vite dev proxy and `vercel.json` production rewrite for same-origin cookies).
- Include one-click **"Fill Demo User"** and **"Fill Demo Admin"** buttons on Login, debounced URL-synced search/filters (`useSearchParams`), loading skeletons, toast notifications, seat urgency badges (green / amber low-seat / red Sold Out / gray Event Started), and custom confirmation modals (NEVER `window.alert` or `window.confirm`).

## Workflow Rules (STRICT — NEVER BREAK THESE)
1. **One Step Only:** Build ONLY the exact step requested. Never jump ahead or scaffold future features.
2. **Strict TDD for Backend:**
   - In RED prompts, write ONLY failing tests, run `npm test` to confirm they fail, and STOP.
   - In GREEN prompts, write minimal clean code to make tests pass, run `npm test` to confirm all tests pass, and STOP.
3. **Never Run `git commit`:** At the end of every step, give me the exact `git add` and `git commit` command to run, with **two blank lines** before the co-author trailer:
   `Co-authored-by: OpenAI Codex <codex@openai.com>`
4. **Mandatory Simple Explanation:** After every step, explain in clear, beginner-friendly English:
   - What files were created or changed
   - How the code works step by step
   - WHY we designed it this way (so I can defend every decision in interviews)
