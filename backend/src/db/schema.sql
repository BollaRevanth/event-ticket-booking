BEGIN;

CREATE TABLE IF NOT EXISTS users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'ADMIN')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS events (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    event_code TEXT NOT NULL,
    name TEXT NOT NULL,
    venue TEXT NOT NULL,
    category TEXT NOT NULL,
    event_date TIMESTAMPTZ NOT NULL,
    ticket_price NUMERIC(10,2) NOT NULL CHECK (ticket_price >= 0),
    seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE events
    ADD COLUMN IF NOT EXISTS description TEXT,
    ADD COLUMN IF NOT EXISTS image_url TEXT,
    ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS artist_name VARCHAR(150),
    ADD COLUMN IF NOT EXISTS artist_role VARCHAR(100),
    ADD COLUMN IF NOT EXISTS artist_image_url TEXT,
    ADD COLUMN IF NOT EXISTS booking_start_date TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS booking_end_date TIMESTAMPTZ NULL;

CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users (id),
    event_id INTEGER NOT NULL REFERENCES events (id) ON DELETE RESTRICT,
    tickets INTEGER NOT NULL CHECK (tickets > 0),
    total_price NUMERIC(10,2) NOT NULL,
    booked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_events_code_lower ON events (LOWER(event_code));
CREATE INDEX IF NOT EXISTS idx_events_event_date ON events (event_date);
CREATE INDEX IF NOT EXISTS idx_events_category_date ON events (category, event_date);
CREATE INDEX IF NOT EXISTS idx_events_ticket_price ON events (ticket_price);
CREATE INDEX IF NOT EXISTS idx_events_featured_date ON events (event_date) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_bookings_user_booked_at ON bookings (user_id, booked_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_event_id ON bookings (event_id);

COMMIT;
