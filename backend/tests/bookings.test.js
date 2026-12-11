const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db/pool');

const eventDetails = {
  eventCode: 'CON-101',
  name: 'City Concert',
  venue: 'Riverside Hall',
  category: 'concert',
  ticketPrice: 19.99,
};

async function insertEvent({ seatsAvailable = 10, daysFromNow = 7 } = {}) {
  const { eventCode, name, venue, category, ticketPrice } = eventDetails;
  const { rows: [event] } = await pool.query(
    'INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)' +
    " VALUES ($1, $2, $3, $4, NOW() + $5::integer * INTERVAL '1 day', $6, $7) RETURNING id, event_date",
    [eventCode, name, venue, category, daysFromNow, ticketPrice, seatsAvailable],
  );
  return { id: event.id, eventDate: event.event_date.toISOString() };
}

async function loginAs(role, email = role.toLowerCase() + '@example.com') {
  const password = 'TicketBooking123!';
  const passwordHash = await bcrypt.hash(password, 4);
  const { rows: [user] } = await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
    ['Booking ' + role, email, passwordHash, role],
  );

  const client = request.agent(app);
  await client.post('/api/auth/login').send({ email, password }).expect(200);
  return { client, userId: user.id };
}

async function seatsFor(eventId) {
  const { rows: [event] } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [eventId]);
  return event.seats_available;
}

async function bookingsFor(eventId) {
  const { rows } = await pool.query(
    'SELECT id, user_id, event_id, tickets, total_price::text, booked_at, status FROM bookings WHERE event_id = $1',
    [eventId],
  );
  return rows;
}

describe('Booking and seat route access', () => {
  test.each([
    ['add-seats', 'ADMIN', { seats: 50 }],
    ['book', 'USER', { tickets: 2 }],
  ])('POST /api/events/:id/%s rejects anonymous requests and reports unknown events',
    async (action, role, payload) => {
      const { id } = await insertEvent();
      await request(app).post('/api/events/' + id + '/' + action).send(payload).expect(401);

      const { client } = await loginAs(role);
      const response = await client.post('/api/events/999999/' + action).send(payload).expect(404);
      expect(response.body.error).toMatch(/\bevent\b.*\bnot found\b/i);
    });

  test.each([
    ['add-seats', 'not-a-number', 'ADMIN', { seats: 50 }],
    ['book', '0', 'USER', { tickets: 2 }],
  ])('POST /api/events/:id/%s returns a JSON 400 for invalid ID %s', async (action, id, role, payload) => {
    const { client } = await loginAs(role);
    const response = await client.post('/api/events/' + id + '/' + action).send(payload).expect(400);

    expect(response.body).toEqual({ error: expect.stringMatching(/^id:/) });
  });
});

describe('POST /api/events/:id/add-seats', () => {
  test('lets an admin add 50 seats and returns the increased availability', async () => {
    const { id } = await insertEvent({ seatsAvailable: 10 });
    const { client } = await loginAs('ADMIN');

    const response = await client.post('/api/events/' + id + '/add-seats').send({ seats: 50 }).expect(200);

    expect(response.body.event ?? response.body).toMatchObject({ seatsAvailable: 60 });
    expect(await seatsFor(id)).toBe(60);
  });

  test('rejects a regular user with 403 and preserves availability', async () => {
    const { id } = await insertEvent({ seatsAvailable: 10 });
    const { client } = await loginAs('USER');

    await client.post('/api/events/' + id + '/add-seats').send({ seats: 50 }).expect(403);
    expect(await seatsFor(id)).toBe(10);
  });

  test.each([0, -5, 2.5, 'fifty'])('rejects an invalid seat amount (%p) with 400', async (seats) => {
    const { id } = await insertEvent({ seatsAvailable: 10 });
    const { client } = await loginAs('ADMIN');

    const response = await client.post('/api/events/' + id + '/add-seats').send({ seats }).expect(400);

    expect(response.body.error).toMatch(/\bseats?\b/i);
    expect(await seatsFor(id)).toBe(10);
  });
});

describe('POST /api/events/:id/book', () => {
  test.each([
    [2, '39.98'],
    [3, '59.97'],
  ])('books %i tickets at 19.99 each for an exact total of %s', async (tickets, totalPrice) => {
    const { id } = await insertEvent({ seatsAvailable: 10 });
    const { client, userId } = await loginAs('USER');

    const response = await client.post('/api/events/' + id + '/book').send({ tickets }).expect(201);

    const booking = response.body.booking ?? response.body;
    expect(booking).toMatchObject({
      id: expect.any(Number),
      userId,
      eventId: id,
      tickets,
      bookedAt: expect.any(String),
      status: 'confirmed',
    });
    expect([totalPrice, Number(totalPrice)]).toContain(booking.totalPrice);
    expect(await seatsFor(id)).toBe(10 - tickets);

    const stored = await bookingsFor(id);
    expect(stored).toEqual([{
      id: booking.id,
      user_id: userId,
      event_id: id,
      tickets,
      total_price: totalPrice,
      booked_at: expect.any(Date),
      status: 'confirmed',
    }]);
    expect(Date.parse(booking.bookedAt)).toBe(stored[0].booked_at.getTime());
  });

  test.each([0, -2, 1.5, 'two'])('rejects an invalid ticket count (%p) without changing seats', async (tickets) => {
    const { id } = await insertEvent({ seatsAvailable: 4 });
    const { client } = await loginAs('USER');

    const response = await client.post('/api/events/' + id + '/book').send({ tickets }).expect(400);

    expect(response.body.error).toMatch(/\btickets?\b/i);
    expect(await seatsFor(id)).toBe(4);
    expect(await bookingsFor(id)).toEqual([]);
  });

  test('rejects requests for more tickets than available without changing seats', async () => {
    const { id } = await insertEvent({ seatsAvailable: 2 });
    const { client } = await loginAs('USER');

    const response = await client.post('/api/events/' + id + '/book').send({ tickets: 3 }).expect(400);

    expect(response.body.error).toMatch(/(?:not enough|insufficient|only|available|exceed|remaining)/i);
    expect(response.body.error).toMatch(/\b(?:seats?|tickets?)\b/i);
    expect(await seatsFor(id)).toBe(2);
    expect(await bookingsFor(id)).toEqual([]);
  });

  test.each([
    ['in the past', -1],
    ['at the database time when inserted', 0],
  ])('rejects an event dated %s without changing seats', async (_, daysFromNow) => {
    const { id } = await insertEvent({ seatsAvailable: 4, daysFromNow });
    const { client } = await loginAs('USER');

    await client.post('/api/events/' + id + '/book').send({ tickets: 2 }).expect(400);

    expect(await seatsFor(id)).toBe(4);
    expect(await bookingsFor(id)).toEqual([]);
  });

  test('keeps the booked total when an admin changes the event price', async () => {
    const { id, eventDate } = await insertEvent({ seatsAvailable: 10 });
    const { client: buyer } = await loginAs('USER');
    const { client: admin } = await loginAs('ADMIN');

    const response = await buyer.post('/api/events/' + id + '/book').send({ tickets: 3 }).expect(201);
    const booking = response.body.booking ?? response.body;
    const seatsAvailable = await seatsFor(id);
    await admin.put('/api/events/' + id).send({
      ...eventDetails, eventDate, ticketPrice: 29.99, seatsAvailable,
    }).expect(200);

    const { rows: [event] } = await pool.query('SELECT ticket_price::text FROM events WHERE id = $1', [id]);
    expect(event.ticket_price).toBe('29.99');
    expect(await bookingsFor(id)).toMatchObject([{ id: booking.id, total_price: '59.97' }]);
  });

  test('blocks an admin from deleting an event after a confirmed booking', async () => {
    const { id } = await insertEvent();
    const { client: buyer } = await loginAs('USER');
    const { client: admin } = await loginAs('ADMIN');

    await buyer.post('/api/events/' + id + '/book').send({ tickets: 2 }).expect(201);
    await admin.delete('/api/events/' + id).expect(409);

    expect(await seatsFor(id)).toBe(8);
    expect(await bookingsFor(id)).toMatchObject([{ status: 'confirmed' }]);
  });

  test('allows only one of two concurrent requests to claim the last seats', async () => {
    const { id } = await insertEvent({ seatsAvailable: 2 });
    const first = await loginAs('USER', 'first-buyer@example.com');
    const second = await loginAs('USER', 'second-buyer@example.com');

    const responses = await Promise.all([
      first.client.post('/api/events/' + id + '/book').send({ tickets: 2 }),
      second.client.post('/api/events/' + id + '/book').send({ tickets: 2 }),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 400]);
    const winningUserId = responses[0].status === 201 ? first.userId : second.userId;
    expect(await seatsFor(id)).toBe(0);
    expect(await bookingsFor(id)).toMatchObject([{
      event_id: id, user_id: winningUserId, tickets: 2, status: 'confirmed',
    }]);
  });
});
