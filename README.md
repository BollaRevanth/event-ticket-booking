# Encore · Event Ticket Booking

Encore is a full-stack ticket booking application. Attendees can browse upcoming events, search and filter the catalog, book tickets, and cancel their own bookings before an event starts. Admins can create and edit events, add seats, and delete events that have no booking references.

## Live Demo

[Open Encore on Vercel](https://event-ticket-booking-pied.vercel.app)

| Account | Email | Password |
| --- | --- | --- |
| Demo User | `user@example.com` | `DemoUser123!` |
| Demo Admin | `admin@example.com` | `DemoAdmin123!` |

Use **Fill Demo User** or **Fill Demo Admin** on the login page. These accounts match the [demo seed](./backend/src/db/seed.js) and also work in a freshly seeded local database. The [Render free-tier API](https://encore-event-booking-api.onrender.com) may take about 30 seconds to wake on the first request after being idle.

## Screenshots

### Attendee Experience (USER)

**Hero banner**

Browse featured events and jump straight to event details or booking.

![Encore featured event hero banner](./docs/screenshots/hero-banner.png)

**Events catalog**

Search and filter upcoming events, then compare prices and seat availability.

![Events catalog with search filters and event cards](./docs/screenshots/events-catalog.png)

**Booking modal**

Review event details, choose a ticket quantity, and see the estimated total before booking.

![Ticket booking dialog with event details, ticket quantity, and estimated total](./docs/screenshots/event-booking-model.png)

**My Bookings**

Check booking status and cancel eligible reservations.

![My Bookings page](./docs/screenshots/my-bookings.png)

---

### Admin Experience (ADMIN)

**Admin dashboard**

Create or edit events, add seats, and manage the upcoming events list.

![Admin event management dashboard](./docs/screenshots/admin-dashboard.png)

## Tech Stack & Architecture

- **Backend** — Node.js and Express in CommonJS JavaScript, with Zod validation and bcrypt password hashing. The production API runs on Render.
- **Database** — PostgreSQL 17 in local Docker and CI, with Neon as the production database. The API uses `pg.Pool`, parameterized SQL, and explicit transactions.
- **Frontend** — React, React Router, Vite, and Tailwind CSS. Vercel serves the SPA and forwards `/api` requests to Render through [frontend/vercel.json](./frontend/vercel.json), so the browser sends the `HttpOnly`, `SameSite=Lax` JWT cookie to a same-origin URL. The shared Fetch client uses `credentials: 'include'`.
- **Testing and CI** — Jest and Supertest run against PostgreSQL. Vitest, jsdom, and React Testing Library cover the frontend. GitHub Actions runs both suites and builds the frontend on every push.

## Engineering decisions

- **Clear backend layers.** Routes declare authorization and validation, controllers handle HTTP requests and responses, services apply business rules and coordinate transactions, and repositories own SQL. The frontend keeps HTTP requests in API helpers so pages can focus on UI and state.
- **Cookie authentication with Bearer support.** Login sets a JWT in an `HttpOnly`, `SameSite=Lax` cookie with `Secure` enabled in production. It also returns the token for API clients using an `Authorization: Bearer <token>` header. The SPA restores its session through `GET /api/auth/me` and keeps only the user in its auth state. Public registration always creates a `USER`, and admin authorization checks the current role in PostgreSQL.
- **Parameterized SQL and targeted indexes.** User values are bound as parameters, including in searches that assemble optional conditions. The six original indexes cover `LOWER(event_code)` uniqueness, `event_date`, `(category, event_date)`, `ticket_price`, `(user_id, booked_at DESC)`, and `bookings.event_id`. A partial date index covers featured events.
- **Atomic booking and cancellation.** Booking deducts seats with one conditional `UPDATE` that checks availability and the event start time. PostgreSQL serializes competing updates on the event row, and the seat deduction and booking insert commit together. Cancellation locks the booking with `SELECT ... FOR UPDATE`, checks ownership and status, and changes the status and restores seats in one transaction. A second cancellation waits, then sees the cancelled status and leaves the seat count alone.
- **Database time and exact prices.** Events use `TIMESTAMPTZ`. PostgreSQL `NOW()` checks the event start and optional registration window inside the atomic seat update. Registration opens at its start time and closes at its end time. PostgreSQL computes and stores each booking total as `NUMERIC(10,2)`, so later price edits preserve past totals.
- **Safe event deletion.** The service returns `409 Conflict` for active confirmed bookings. The `ON DELETE RESTRICT` foreign key provides a database-level guard and preserves cancelled booking history as well.

## Local Setup

Install Node.js **22.12 or newer in the 22.x line**, npm, and Docker with Compose. Run the following from the repository root unless a block changes directories. The examples use PowerShell.

### 1. Start PostgreSQL

```powershell
docker compose up -d
docker compose ps
```

Wait until the `postgres` service reports healthy. On first startup with a fresh volume, the init script creates `event_booking` and `event_booking_test`. If port `5432` is already in use, set `$env:POSTGRES_PORT = '55432'` before starting Compose and use that port in both database URLs below.

### 2. Configure, install, and seed the backend

```powershell
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Set these values in `backend/.env`. Paste the generated secret in place of the sample value. The backend must listen on port `5000` to match the Vite development proxy.

```dotenv
PORT=5000
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/event_booking
TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/event_booking_test
JWT_SECRET=paste-your-generated-secret-here
```

```powershell
cd backend
npm ci
npm run seed
npm run dev
```

The seed applies the schema and creates or updates eight demo events, including four featured events. Rerunning it preserves event IDs, prices, seat counts, and existing registration windows. On a fresh seed, one event opens registration three days later. The API health endpoint is [localhost:5000/api/health](http://localhost:5000/api/health).

To upgrade an existing Docker volume without seeding demo data, apply the idempotent schema from the repository root.

```powershell
Get-Content -Raw backend/src/db/schema.sql | docker compose exec -T postgres psql -U postgres -d event_booking -v ON_ERROR_STOP=1
```

### 3. Start the frontend

Open a second terminal at the repository root.

```powershell
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). Vite forwards `/api` requests to Express at `http://127.0.0.1:5000`, so the browser sees a same-origin API and can use the session cookie. The login page has **Fill Demo Admin** and **Fill Demo User** buttons.

Use the credentials in [Live Demo](#live-demo) after running the local seed. If you deploy your own copy to Vercel, set the project root to `frontend`, set your API hostname in [frontend/vercel.json](./frontend/vercel.json), and leave `VITE_API_URL` unset to use the same-origin rewrite.

## API reference

Use a login cookie or send `Authorization: Bearer <token>` for authenticated requests. The browser app uses the cookie.

| Method | Endpoint | Auth / role | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Check that the API is running. |
| POST | `/api/auth/register` | Public | Create a regular user from `name`, `email`, and `password`. |
| POST | `/api/auth/login` | Public | Sign in with `email` and `password`, set the cookie, and return `{ token, user }`. |
| GET | `/api/auth/me` | Signed in | Return the current user. |
| POST | `/api/auth/logout` | Public | Clear the login cookie. |
| GET | `/api/events` | Signed in | List upcoming events, earliest first. |
| GET | `/api/events/search` | Signed in | Search upcoming events by name, venue, category, date range, or price range. |
| POST | `/api/events` | Admin | Create an event. |
| PUT | `/api/events/:id` | Admin | Update an event using the full event payload. |
| DELETE | `/api/events/:id` | Admin | Delete an event with no booking references. |
| POST | `/api/events/:id/add-seats` | Admin | Increase availability by the positive integer `seats`. |
| POST | `/api/events/:id/book` | Signed in | Book a positive integer number of `tickets` for an upcoming event. |
| GET | `/api/bookings/me` | Signed in | List the current user’s bookings with event details, newest first. |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancel a confirmed booking before the event starts and restore its seats. |

**Event payload:** `eventCode`, `name`, `venue`, `category`, `eventDate` (ISO timestamp with time zone), `ticketPrice`, and `seatsAvailable`. Optional fields are `description`, `imageUrl`, `isFeatured`, `artistName`, `artistRole`, `artistImageUrl`, `bookingStartDate`, and `bookingEndDate`. Image URLs use HTTP(S). Omitted optional fields keep their existing values on update, and explicit `null` clears nullable fields. Event codes are trimmed and uppercased. The registration window must start before the event, end at or before the event, and have its start before its end when both are supplied.

**Search query:** `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, and `maxPrice` are optional. Name and venue are case-insensitive substring matches. Category is a case-insensitive exact match. Date and price bounds are inclusive, with date-only values covering UTC calendar days.

Errors use `{ "error": "..." }`. Common responses include `400` for invalid input or a rejected booking, `401` for missing or invalid authentication, `403` for insufficient permissions, `404` for a missing resource, and `409` for duplicate codes or emails and for blocked event deletion.

## Running Tests

Run the backend commands from `backend/` after installing dependencies and starting PostgreSQL.

```powershell
npm test
npm run test:coverage
```

Jest applies the schema and resets tables between tests in `event_booking_test`. Coverage reports go to `backend/coverage/`.

Run the frontend commands from `frontend/` after installing dependencies.

```powershell
npm test
npm run build
```

Frontend tests mock API responses and use jsdom. The production bundle goes to `frontend/dist/`. On every push, [GitHub Actions](.github/workflows/ci.yml) runs two independent jobs. The backend job uses a PostgreSQL 17 service that creates `event_booking_test`. The frontend job runs Vitest and builds the SPA.

## Test Report Summary

| Test run | Passing suites or files | Passing test cases |
| --- | ---: | ---: |
| Backend `npm test` (Jest + Supertest) | 7 | 104 |
| Frontend `npm test` (Vitest) | 4 | 29 |

| Business rule | What the tests verify | Test files |
| --- | --- | --- |
| Duplicate event code rejection | Case-insensitive duplicates return `409` on create and update. An event can keep its own code. The admin form displays the conflict. | [events.test.js](./backend/tests/events.test.js), [adminDashboard.test.jsx](./frontend/tests/adminDashboard.test.jsx) |
| Concurrent last-seat booking protection | Only one request claims the last seats. With 15 simultaneous requests for five seats, exactly five succeed and inventory ends at zero. | [bookings.test.js](./backend/tests/bookings.test.js), [eventMetadata.test.js](./backend/tests/eventMetadata.test.js) |
| Repeat cancellation handling | Sequential and concurrent repeat attempts return `400` after the first success, and seats are restored once. | [cancellation.test.js](./backend/tests/cancellation.test.js) |
| Ticket quantity validation | Zero, negative, fractional, non-numeric, and over-capacity quantities are rejected. The API leaves inventory unchanged. | [bookings.test.js](./backend/tests/bookings.test.js), [eventsAndBookings.test.jsx](./frontend/tests/eventsAndBookings.test.jsx) |
| Authentication and role-based access | Cookie and Bearer authentication work. Anonymous requests are rejected, registration creates regular users, and regular users are blocked from admin event actions and pages. | [auth.test.js](./backend/tests/auth.test.js), [events.test.js](./backend/tests/events.test.js), [bookings.test.js](./backend/tests/bookings.test.js), [auth.test.jsx](./frontend/tests/auth.test.jsx), [adminDashboard.test.jsx](./frontend/tests/adminDashboard.test.jsx) |
| Registration windows | Booking fails before sales open or after they close, succeeds during the window, and invalid date ordering is rejected. | [eventMetadata.test.js](./backend/tests/eventMetadata.test.js), [adminDashboard.test.jsx](./frontend/tests/adminDashboard.test.jsx) |

## Scaling & High-Concurrency Design

Today, PostgreSQL is the source of truth for bookings and inventory. Express compresses eligible responses. The backend defaults to 20 connections per process via `DB_POOL_MAX`, with 30-second idle, five-second connection, and ten-second statement timeouts. Production uses TLS for PostgreSQL with certificate verification disabled for the configured provider. Place Express behind one trusted reverse proxy and restrict direct access to the backend so forwarded client addresses come from that proxy. [Express proxy configuration](https://expressjs.com/guide/behind-proxies/)

- **Pool across replicas.** Put PgBouncer in transaction-pooling mode in front of PostgreSQL when scaling API replicas. Budget connections across all replicas and workers, and keep booking transactions short.
- **Queue flash sales.** With 2,000+ users competing for 200 seats, admit buyers in bounded batches. A Redis Lua script could atomically check available capacity, decrement it, and record a short-lived reservation. Expire abandoned holds and release them once. Persist confirmed bookings in PostgreSQL, with its conditional seat update as the final guard.
- **Deduplicate writes.** Accept an `Idempotency-Key` scoped to the user and operation. Persist the request fingerprint and result in the booking transaction so retries replay the recorded result. Reject reuse of a key with a different payload.
- **Keep reads cheap.** Add cursor pagination by event date and ID. Cache short-lived catalog and search responses, invalidate affected entries after updates, and verify availability against PostgreSQL when booking.
- **Share rate limits.** A Redis-backed rate limiter could enforce the same per-user and per-IP limits across replicas. PgBouncer, Redis, request deduplication, and caching are proposed scaling steps.

## My AI Usage

- **OpenAI Codex CLI** helped scaffold the tests and application, implement changes in Red → Green → Refactor steps, and fix bugs found during review. I used [AGENTS.md](./AGENTS.md) to define the repository rules and scoped each task.
- **Gemini** helped review architecture decisions and provided deployment guidance for Neon, Render, and Vercel.
- **ChatGPT** helped review the live deployed app for QA.

I directed the requirements and test cases, reviewed the code, and manually verified the changes, test results, and commits. The [unedited prompts and session logs](./prompts/) are available for review.
