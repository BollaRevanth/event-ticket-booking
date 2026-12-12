const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db/pool');
const eventRepository = require('../src/repositories/eventRepository');

let admin;
let buyer;
let dates;

beforeEach(async () => {
  const { rows: users } = await pool.query(
    "INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', 'admin@example.test', 'fixture', 'ADMIN'), ('Buyer', 'buyer@example.test', 'fixture', 'USER') RETURNING id",
  );
  [admin, buyer] = users.map(({ id }) => 'Bearer ' + jwt.sign({}, process.env.JWT_SECRET, { subject: String(id) }));
  const { rows: [times] } = await pool.query(
    `SELECT NOW() - INTERVAL '2 days' AS earlier, NOW() - INTERVAL '1 day' AS past,
            NOW() + INTERVAL '1 day' AS tomorrow, NOW() + INTERVAL '2 days' AS later,
            NOW() + INTERVAL '7 days' AS event_date`,
  );
  dates = Object.fromEntries(Object.entries(times).map(([key, value]) => [key, value.toISOString()]));
});

function payload() {
  return {
    eventCode: '  jazz-101  ', name: 'Late Night Jazz', venue: 'Blue Room', category: 'Music',
    ticketPrice: 19.99, seatsAvailable: 5, eventDate: dates.event_date,
    description: 'A live jazz quartet.', imageUrl: 'https://example.test/jazz.jpg', isFeatured: true,
    artistName: 'Maya Lane', artistRole: 'Bandleader', artistImageUrl: 'http://example.test/maya.jpg',
    bookingStartDate: dates.past, bookingEndDate: dates.later,
  };
}

function createEvent(overrides = {}) {
  return request(app).post('/api/events').set('Authorization', admin).send({ ...payload(), ...overrides });
}

function book(id) {
  return request(app).post('/api/events/' + id + '/book').set('Authorization', buyer).send({ tickets: 1 });
}

async function inventory(id) {
  const { rows: [row] } = await pool.query(
    `SELECT seats_available AS seats,
            (SELECT COUNT(*)::int FROM bookings WHERE event_id = $1) AS bookings
     FROM events WHERE id = $1`,
    [id],
  );
  return row;
}

test('creates, updates and reads all metadata through the event projections', async () => {
  const { body: { event } } = await createEvent().expect(201);
  expect(event).toMatchObject({ ...payload(), eventCode: 'JAZZ-101', ticketPrice: '19.99' });

  const changes = {
    description: 'Two live sets.', imageUrl: '', isFeatured: false, artistName: 'Maya Lane Quartet',
    artistRole: 'Headliner', artistImageUrl: null, bookingStartDate: null, bookingEndDate: dates.event_date,
  };
  const update = request(app).put('/api/events/' + event.id).set('Authorization', admin);
  const { body: { event: updated } } = await update.send({ ...payload(), ...changes }).expect(200);
  expect(updated).toMatchObject({ ...changes, imageUrl: null });

  const { body: list } = await request(app).get('/api/events').set('Authorization', buyer).expect(200);
  const { body: search } = await request(app).get('/api/events/search?name=late').set('Authorization', buyer).expect(200);
  expect(list.events).toEqual([updated]);
  expect(search.events).toEqual([updated]);
  expect(await eventRepository.getById(event.id)).toMatchObject({
    ...changes, imageUrl: null, bookingEndDate: new Date(dates.event_date),
  });
});

test('preserves metadata omitted by older clients and checks saved dates against an updated event date', async () => {
  const { body: { event } } = await createEvent().expect(201);
  const { eventCode, name, venue, category, eventDate, ticketPrice, seatsAvailable } = payload();
  const legacy = { eventCode, name, venue, category, eventDate, ticketPrice, seatsAvailable };
  const update = () => request(app).put('/api/events/' + event.id).set('Authorization', admin);
  const { body } = await update().send({ ...legacy, name: 'New title' }).expect(200);
  expect(body.event).toMatchObject({
    name: 'New title', isFeatured: true, description: event.description, bookingEndDate: dates.later,
  });
  await update().send({ ...legacy, eventDate: dates.tomorrow }).expect(400);
});

test.each([
  ['bookingStartDate', 'later'], ['bookingEndDate', 'earlier'],
  ['bookingEndDate', 'beyondEvent'], ['bookingStartDate', 'event_date'],
])('rejects invalid registration order for %s at %s', async (field, date) => {
  const overrides = date === 'event_date' ? { bookingEndDate: null } : {};
  await createEvent({
    ...overrides, [field]: date === 'beyondEvent' ? '9999-12-01T00:00:00Z' : dates[date],
  }).expect(400);
});

test.each(['imageUrl', 'artistImageUrl'])('rejects non-HTTP(S) %s', async (field) => {
  await createEvent({ [field]: 'ftp://example.test/image.jpg' }).expect(400);
});

test.each([
  ['future', 'Ticket sales have not opened yet'],
  ['closed', 'Registration for this event has closed'],
  ['past', 'Cannot book tickets for a past event'],
])('rejects %s events without changing inventory', async (state, error) => {
  const windows = {
    future: { bookingStartDate: dates.tomorrow },
    closed: { bookingStartDate: dates.earlier, bookingEndDate: dates.past },
    past: { eventDate: dates.past, bookingStartDate: null, bookingEndDate: null },
  };
  const { body: { event } } = await createEvent(windows[state]).expect(201);
  await book(event.id).expect(400, { error });
  expect(await inventory(event.id)).toEqual({ seats: 5, bookings: 0 });
});

test('books inside a registration window and preserves exact pricing', async () => {
  const { body: { event } } = await createEvent().expect(201);
  expect(event).toMatchObject({ bookingStartDate: dates.past, bookingEndDate: dates.later });
  const { body: { booking } } = await book(event.id).expect(201);
  expect(booking).toMatchObject({ status: 'confirmed', totalPrice: '19.99' });
  expect(await inventory(event.id)).toEqual({ seats: 4, bookings: 1 });
});

test('allows only five of fifteen simultaneous bookings in an open window', async () => {
  const { body: { event } } = await createEvent().expect(201);
  expect(event.bookingEndDate).toBe(dates.later);
  const replies = await Promise.all(Array.from({ length: 15 }, () => book(event.id)));
  expect(replies.map(({ status }) => status).sort()).toEqual([
    ...Array(5).fill(201), ...Array(10).fill(400),
  ]);
  expect(replies.filter(({ status }) => status === 400).map(({ body }) => body.error))
    .toEqual(Array(10).fill('Not enough seats available'));
  expect(await inventory(event.id)).toEqual({ seats: 0, bookings: 5 });
});
