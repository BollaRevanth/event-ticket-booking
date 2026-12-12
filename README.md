# Encore · Event Ticket Booking

Encore is a full-stack ticket booking application. Attendees can browse upcoming events, search and filter the catalog, book tickets, and cancel their own bookings before an event starts. Admins can create and edit events, add seats, and delete events that have no booking references.

## Tech stack

- **Backend** · Node.js and Express in CommonJS JavaScript, with Zod validation, bcrypt password hashing, and JWT authentication.
- **Database** · PostgreSQL 17 via a `pg.Pool`, parameterized SQL, and explicit database transactions.
- **Frontend** · React, React Router, Vite, and Tailwind CSS in JavaScript. The shared Fetch client sends cookies with `credentials: 'include'`.
- **Tests** · Jest and Supertest against a real PostgreSQL test database. Vitest, jsdom, and React Testing Library cover the frontend.

## Engineering decisions

- **Clear backend layers.** Routes declare authorization and validation, controllers handle HTTP requests and responses, services apply business rules and coordinate transactions, and repositories own SQL. The frontend keeps HTTP requests in API helpers so pages can focus on UI and state.
- **Cookie authentication with Bearer support.** Login sets a JWT in an `HttpOnly`, `SameSite=Lax` cookie with `Secure` enabled in production. It also returns the token for API clients using an `Authorization: Bearer <token>` header. The SPA restores its session through `GET /api/auth/me` and keeps only the user in its auth state. Public registration always creates a `USER`, and admin authorization checks the current role in PostgreSQL.
- **Parameterized SQL and targeted indexes.** User values are bound as parameters, including in searches that assemble optional conditions. The six original indexes cover `LOWER(event_code)` uniqueness, `event_date`, `(category, event_date)`, `ticket_price`, `(user_id, booked_at DESC)`, and `bookings.event_id`. A partial date index covers featured events.
- **Atomic booking and cancellation.** Booking deducts seats with one conditional `UPDATE` that checks availability and the event start time. PostgreSQL serializes competing updates on the event row, and the seat deduction and booking insert commit together. Cancellation locks the booking with `SELECT ... FOR UPDATE`, checks ownership and status, and changes the status and restores seats in one transaction. A second cancellation waits, then sees the cancelled status and leaves the seat count alone.
- **Database time and exact prices.** Events use `TIMESTAMPTZ`. PostgreSQL `NOW()` checks the event start and optional registration window inside the atomic seat update. Registration opens at its start time and closes at its end time. PostgreSQL computes and stores each booking total as `NUMERIC(10,2)`, so later price edits preserve past totals.
- **Safe event deletion.** The service returns `409 Conflict` for active confirmed bookings. The `ON DELETE RESTRICT` foreign key provides a database-level guard and preserves cancelled booking history as well.

## Quick start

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

| Account | Email | Password |
| --- | --- | --- |
| Demo Admin | `admin@example.com` | `DemoAdmin123!` |
| Demo User | `user@example.com` | `DemoUser123!` |

These accounts are for local development. The seed command rejects production mode. For a Vercel deployment, set the project root to `frontend` and replace the placeholder Render hostname in [vercel.json](frontend/vercel.json). Leave `VITE_API_URL` unset so browser requests go through the same-origin `/api` rewrite. The fallback rewrite serves the React app for direct visits to routes such as `/admin`.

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

## Tests and CI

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

## Scaling & High-Concurrency Design

Today, PostgreSQL is the source of truth for bookings and inventory. Express compresses eligible responses. The backend defaults to 20 connections per process via `DB_POOL_MAX`, with 30-second idle, five-second connection, and ten-second statement timeouts. Production uses TLS for PostgreSQL with certificate verification disabled for the configured provider. Place Express behind one trusted reverse proxy and restrict direct access to the backend so forwarded client addresses come from that proxy. [Express proxy configuration](https://expressjs.com/guide/behind-proxies/)

- **Pool across replicas.** Put PgBouncer in transaction-pooling mode in front of PostgreSQL when scaling API replicas. Budget connections across all replicas and workers, and keep booking transactions short.
- **Queue flash sales.** With 2,000+ users competing for 200 seats, admit buyers in bounded batches. A Redis Lua script could atomically check available capacity, decrement it, and record a short-lived reservation. Expire abandoned holds and release them once. Persist confirmed bookings in PostgreSQL, with its conditional seat update as the final guard.
- **Deduplicate writes.** Accept an `Idempotency-Key` scoped to the user and operation. Persist the request fingerprint and result in the booking transaction so retries replay the recorded result. Reject reuse of a key with a different payload.
- **Keep reads cheap.** Add cursor pagination by event date and ID. Cache short-lived catalog and search responses, invalidate affected entries after updates, and verify availability against PostgreSQL when booking.
- **Share rate limits.** A Redis-backed rate limiter could enforce the same per-user and per-IP limits across replicas. PgBouncer, Redis, request deduplication, and caching are proposed scaling steps.

## My AI Usage

I directed OpenAI Codex with [AGENTS.md](AGENTS.md) and gave it one scoped step at a time. For backend features I enforced separate **Red → Green → Refactor** phases in the commit history. I used the changes and verification results at each handoff as review checkpoints before committing. The [prompts directory](prompts/) contains the raw, unedited project instructions and step prompts from this session.
