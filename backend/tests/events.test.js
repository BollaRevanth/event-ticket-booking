const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db/pool');

let eventPayload;

beforeAll(async () => {
  const { rows: [{ event_date: eventDate }] } = await pool.query(
    "SELECT NOW() + INTERVAL '7 days' AS event_date",
  );

  eventPayload = {
    eventCode: 'CON-101',
    name: 'City Concert',
    venue: 'Riverside Hall',
    category: 'concert',
    eventDate: eventDate.toISOString(),
    ticketPrice: 49.5,
    seatsAvailable: 120,
  };
});

async function loginAs(role) {
  const name = `Test ${role}`;
  const email = `${role.toLowerCase()}@example.com`;
  const password = 'TicketBooking123!';
  const passwordHash = await bcrypt.hash(password, 4);
  await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)',
    [name, email, passwordHash, role],
  );

  const client = request.agent(app);
  await client.post('/api/auth/login').send({ email, password }).expect(200);
  return client;
}

async function insertEvent(eventCode, daysFromNow = 7) {
  const { rows: [event] } = await pool.query(
    `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
     VALUES ($1, $2, $3, $4, NOW() + $5::integer * INTERVAL '1 day', $6, $7)
     RETURNING id`,
    [eventCode, eventPayload.name, eventPayload.venue, eventPayload.category,
      daysFromNow, eventPayload.ticketPrice, eventPayload.seatsAvailable],
  );
  return event;
}

describe('Event authentication', () => {
  test.each([
    ['get', '/api/events'],
    ['post', '/api/events'],
    ['put', '/api/events/1'],
    ['delete', '/api/events/1'],
  ])('%s %s requires a signed-in user', async (method, url) => {
    await request(app)[method](url).expect(401);
  });
});

describe('Event route IDs', () => {
  test('rejects a nonnumeric ID before updating an event', async () => {
    const admin = await loginAs('ADMIN');
    const response = await admin.put('/api/events/not-a-number').send(eventPayload).expect(400);

    expect(response.body).toEqual({ error: expect.stringMatching(/^id:/) });
  });

  test('rejects an out-of-range ID before deleting an event', async () => {
    const admin = await loginAs('ADMIN');
    const response = await admin.delete('/api/events/2147483648').expect(400);

    expect(response.body).toEqual({ error: expect.stringMatching(/^id:/) });
  });
});

describe('POST /api/events', () => {
  test('creates an event as an admin and stores its normalized event code', async () => {
    const admin = await loginAs('ADMIN');
    const response = await admin.post('/api/events')
      .send({ ...eventPayload, eventCode: '  con-101  ' }).expect(201);

    const event = response.body.event ?? response.body;
    expect(event).toMatchObject({ id: expect.any(Number), eventCode: 'CON-101', name: eventPayload.name });
    const { rows } = await pool.query('SELECT event_code FROM events WHERE id = $1', [event.id]);
    expect(rows).toEqual([{ event_code: 'CON-101' }]);
  });

  test('rejects a regular user with 403', async () => {
    const user = await loginAs('USER');
    await user.post('/api/events').send(eventPayload).expect(403);
  });

  test.each([
    ['ticketPrice', -1],
    ['seatsAvailable', -1],
  ])('rejects a negative %s with 400', async (field, value) => {
    const admin = await loginAs('ADMIN');
    const response = await admin.post('/api/events').send({ ...eventPayload, [field]: value }).expect(400);
    expect(response.body.error).toContain(field);
  });

  test.each(['eventCode', 'name', 'venue', 'category', 'eventDate', 'ticketPrice', 'seatsAvailable'])(
    'rejects a missing %s with 400',
    async (field) => {
      const admin = await loginAs('ADMIN');
      const payload = { ...eventPayload };
      delete payload[field];
      const response = await admin.post('/api/events').send(payload).expect(400);
      expect(response.body.error).toContain(field);
    },
  );

  test('rejects an existing event code with different casing and explains the conflict', async () => {
    const admin = await loginAs('ADMIN');
    await insertEvent('CON-101');

    const response = await admin.post('/api/events')
      .send({ ...eventPayload, eventCode: 'con-101' }).expect(409);

    expect(response.body.error).toMatch(/event[\s_-]*code/i);
    expect(response.body.error).toMatch(/already|duplicate|in use|taken/i);
  });
});

describe('GET /api/events', () => {
  test('returns only upcoming events in date order to a signed-in user', async () => {
    const user = await loginAs('USER');
    const later = await insertEvent('CON-LATER', 14);
    await insertEvent('CON-PAST', -1);
    const sooner = await insertEvent('CON-SOONER', 1);

    const response = await user.get('/api/events').expect(200);
    const events = response.body.events ?? response.body;
    expect(events.map(({ id }) => id)).toEqual([sooner.id, later.id]);
  });
});

describe('PUT /api/events/:id', () => {
  test('updates event details as an admin', async () => {
    const admin = await loginAs('ADMIN');
    const { id } = await insertEvent('CON-101');
    const details = { eventCode: 'CON-202', name: 'Updated Concert', venue: 'Main Hall' };

    const response = await admin.put(`/api/events/${id}`).send({ ...eventPayload, ...details }).expect(200);

    expect(response.body.event ?? response.body).toMatchObject({ id, ...details });
    const { rows } = await pool.query('SELECT event_code, name, venue FROM events WHERE id = $1', [id]);
    expect(rows).toEqual([{ event_code: details.eventCode, name: details.name, venue: details.venue }]);
  });

  test('allows an event to keep its own code when details change', async () => {
    const admin = await loginAs('ADMIN');
    const { id } = await insertEvent('CON-101');
    const response = await admin.put(`/api/events/${id}`)
      .send({ ...eventPayload, eventCode: ' con-101 ', name: 'Renamed Concert' }).expect(200);

    expect(response.body.event ?? response.body).toMatchObject({
      id, eventCode: 'CON-101', name: 'Renamed Concert',
    });
  });

  test('rejects changing the code to one used by another event with 409', async () => {
    const admin = await loginAs('ADMIN');
    const { id } = await insertEvent('CON-101');
    await insertEvent('CON-202');

    await admin.put(`/api/events/${id}`).send({ ...eventPayload, eventCode: 'con-202' }).expect(409);
  });

  test('rejects a regular user with 403', async () => {
    const user = await loginAs('USER');
    const { id } = await insertEvent('CON-101');
    await user.put(`/api/events/${id}`).send(eventPayload).expect(403);
  });

  test('returns an event-specific 404 for an unknown ID', async () => {
    const admin = await loginAs('ADMIN');
    const response = await admin.put('/api/events/999999').send(eventPayload).expect(404);
    expect(response.body.error).toMatch(/\bevent\b.*\bnot found\b/i);
  });
});

describe('DELETE /api/events/:id', () => {
  test('deletes an event without bookings as an admin', async () => {
    const admin = await loginAs('ADMIN');
    const { id } = await insertEvent('CON-101');

    await admin.delete(`/api/events/${id}`).expect(200);

    const { rows } = await pool.query('SELECT id FROM events WHERE id = $1', [id]);
    expect(rows).toHaveLength(0);
  });

  test('rejects a regular user with 403', async () => {
    const user = await loginAs('USER');
    const { id } = await insertEvent('CON-101');
    await user.delete(`/api/events/${id}`).expect(403);
  });

  test('returns an event-specific 404 for an unknown ID', async () => {
    const admin = await loginAs('ADMIN');
    const response = await admin.delete('/api/events/999999').expect(404);
    expect(response.body.error).toMatch(/\bevent\b.*\bnot found\b/i);
  });
});
