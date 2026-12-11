const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db/pool');

const concert = {
  eventCode: 'CON-101',
  name: 'City Concert',
  venue: 'Riverside Hall',
  category: 'concert',
};

async function loginUser(email = 'booking-owner@example.com') {
  const password = 'TicketBooking123!';
  const passwordHash = await bcrypt.hash(password, 4);
  const { rows: [user] } = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
    ['Test Attendee', email, passwordHash],
  );

  const client = request.agent(app);
  await client.post('/api/auth/login').send({ email, password }).expect(200);
  return { client, userId: user.id };
}

async function insertEvent({ daysFromNow = 7, seatsAvailable = 6, ...details } = {}) {
  const event = { ...concert, ...details };
  const { rows: [row] } = await pool.query(
    `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
     VALUES ($1, $2, $3, $4, NOW() + $5::integer * INTERVAL '1 day', 19.99, $6)
     RETURNING id, event_date`,
    [event.eventCode, event.name, event.venue, event.category, daysFromNow, seatsAvailable],
  );
  return { ...event, id: row.id, eventDate: row.event_date.toISOString() };
}

async function insertBooking(userId, event, { tickets = 3, minutesAgo = 60, status = 'confirmed' } = {}) {
  const { rows: [row] } = await pool.query(
    `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at, status)
     SELECT $1, id, $3::integer, ticket_price * $3::integer,
            date_trunc('second', NOW()) - $4::integer * INTERVAL '1 minute', $5
     FROM events WHERE id = $2
     RETURNING id, booked_at`,
    [userId, event.id, tickets, minutesAgo, status],
  );
  return { id: row.id, tickets, bookedAt: row.booked_at.toISOString(), status, event };
}

async function bookingState(id) {
  const { rows: [state] } = await pool.query(
    `SELECT b.status, e.seats_available AS "seatsAvailable"
     FROM bookings b JOIN events e ON e.id = b.event_id WHERE b.id = $1`,
    [id],
  );
  return state;
}

function cancelPath(id) {
  return '/api/bookings/' + id + '/cancel';
}

describe('Booking route authentication', () => {
  test('GET /api/bookings/me returns 401 without authentication', async () => {
    await request(app).get('/api/bookings/me').expect(401);
  });

  test('POST /api/bookings/:id/cancel returns 401 without authentication', async () => {
    const { userId } = await loginUser();
    const event = await insertEvent();
    const { id } = await insertBooking(userId, event);

    await request(app).post(cancelPath(id)).expect(401);
    expect(await bookingState(id)).toEqual({ status: 'confirmed', seatsAvailable: 6 });
  });
});

describe('GET /api/bookings/me', () => {
  test('returns only the signed-in user’s bookings, newest first, with their event and booking details', async () => {
    const owner = await loginUser();
    const other = await loginUser('another-attendee@example.com');
    const concertEvent = await insertEvent();
    const conferenceEvent = await insertEvent({
      eventCode: 'CONF-202', name: 'Developer Summit', venue: 'Conference Center', category: 'conference',
    });

    const middle = await insertBooking(owner.userId, conferenceEvent, {
      minutesAgo: 60, tickets: 2, status: 'cancelled',
    });
    const oldest = await insertBooking(owner.userId, concertEvent, { minutesAgo: 120, tickets: 1 });
    const newest = await insertBooking(owner.userId, concertEvent, { minutesAgo: 30, tickets: 3 });
    await insertBooking(other.userId, conferenceEvent, { minutesAgo: 5 });

    const response = await owner.client.get('/api/bookings/me').expect(200);
    const bookings = response.body.bookings ?? response.body;
    expect(bookings.map(({ id }) => id)).toEqual([newest.id, middle.id, oldest.id]);

    const expected = [[newest, '59.97'], [middle, '39.98'], [oldest, '19.99']];
    for (const [index, [fixture, totalPrice]] of expected.entries()) {
      const booking = bookings[index];
      const { eventCode, name, venue, category, eventDate } = fixture.event;
      expect(booking).toMatchObject({
        tickets: fixture.tickets,
        bookedAt: fixture.bookedAt,
        status: fixture.status,
      });
      expect([totalPrice, Number(totalPrice)]).toContain(booking.totalPrice);
      expect(booking.event ?? booking).toMatchObject({ eventCode, name, venue, category, eventDate });
    }
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  test('lets the owner cancel an upcoming booking and restores exactly the booked seats', async () => {
    const { client, userId } = await loginUser();
    const event = await insertEvent({ seatsAvailable: 6 });
    const { id } = await insertBooking(userId, event, { tickets: 3 });

    await client.post(cancelPath(id)).expect(200);

    expect(await bookingState(id)).toEqual({ status: 'cancelled', seatsAvailable: 9 });
  });

  test('returns a booking-specific 404 for an unknown ID', async () => {
    const { client } = await loginUser();
    const response = await client.post(cancelPath(999999)).expect(404);

    expect(response.body.error).toMatch(/\bbooking\b.*\bnot found\b/i);
  });

  test('returns a JSON 400 for a nonnumeric booking ID', async () => {
    const { client } = await loginUser();
    const response = await client.post(cancelPath('abc')).expect(400);

    expect(response.body).toEqual({ error: expect.stringMatching(/^id:/) });
  });

  test('rejects another user with 403 without changing the booking or seats', async () => {
    const { userId } = await loginUser();
    const other = await loginUser('another-attendee@example.com');
    const event = await insertEvent();
    const { id } = await insertBooking(userId, event);

    await other.client.post(cancelPath(id)).expect(403);

    expect(await bookingState(id)).toEqual({ status: 'confirmed', seatsAvailable: 6 });
  });

  test.each([
    ['in the past', -1],
    ['at the database time when inserted', 0],
  ])('rejects cancellation for an event dated %s without restoring seats', async (_, daysFromNow) => {
    const { client, userId } = await loginUser();
    const event = await insertEvent({ daysFromNow });
    const { id } = await insertBooking(userId, event);

    await client.post(cancelPath(id)).expect(400);

    expect(await bookingState(id)).toEqual({ status: 'confirmed', seatsAvailable: 6 });
  });

  test('rejects a repeat cancellation with 400 and leaves the restored seats unchanged', async () => {
    const { client, userId } = await loginUser();
    const event = await insertEvent();
    const { id } = await insertBooking(userId, event);

    await client.post(cancelPath(id)).expect(200);
    expect(await bookingState(id)).toEqual({ status: 'cancelled', seatsAvailable: 9 });

    await client.post(cancelPath(id)).expect(400);
    expect(await bookingState(id)).toEqual({ status: 'cancelled', seatsAvailable: 9 });
  });

  test('allows only one concurrent cancellation and restores the seats once', async () => {
    const { client, userId } = await loginUser();
    const event = await insertEvent();
    const { id } = await insertBooking(userId, event);

    const responses = await Promise.all([
      client.post(cancelPath(id)),
      client.post(cancelPath(id)),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 400]);
    expect(await bookingState(id)).toEqual({ status: 'cancelled', seatsAvailable: 9 });
  });
});
