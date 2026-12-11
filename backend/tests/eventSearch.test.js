const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db/pool');

const searchPath = '/api/events/search';
const fixtures = [
  ['JAZZ-CITY', 'City Jazz', 'Riverside Hall', 'concert', 2, '25.50'],
  ['JAZZ-SUNSET', 'Sunset Jazz', 'Riverside Studio', 'concert', 5, '50.25'],
  ['JAZZ-THEORY', 'Jazz Theory Summit', 'Riverside Hall', 'conference', 3, '40.00'],
  ['INDIE-NIGHT', 'Indie Night', 'Riverside Hall', 'concert', 2, '25.50'],
  ['JAZZ-UPTOWN', 'Uptown Jazz', 'Central Hall', 'concert', 2, '25.50'],
  ['JAZZ-EARLY', 'Early Jazz', 'Riverside Hall', 'concert', 1, '25.50'],
  ['JAZZ-LATE', 'Late Jazz', 'Riverside Hall', 'concert', 8, '25.50'],
  ['JAZZ-PREMIUM', 'Premium Jazz', 'Riverside Hall', 'concert', 3, '50.26'],
  ['JAZZ-BUDGET', 'Budget Jazz', 'Riverside Hall', 'concert', 3, '25.49'],
];

async function seedEvents() {
  const { rows: [{ base_date: baseDate }] } = await pool.query(
    "SELECT date_trunc('second', NOW()) AS base_date",
  );
  const dates = {};

  for (const [code, name, venue, category, days, price] of fixtures) {
    const { rows: [{ event_date: eventDate }] } = await pool.query(
      `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
       VALUES ($1, $2, $3, $4, $5::timestamptz + $6::integer * INTERVAL '1 day', $7, 100)
       RETURNING event_date`,
      [code, name, venue, category, baseDate, days, price],
    );
    dates[code] = eventDate.toISOString();
  }

  return { startDate: dates['JAZZ-CITY'], endDate: dates['JAZZ-SUNSET'] };
}

async function loginUser() {
  const email = 'search-user@example.com';
  const password = 'TicketBooking123!';
  const passwordHash = await bcrypt.hash(password, 4);
  await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)',
    ['Search User', email, passwordHash],
  );

  const client = request.agent(app);
  await client.post('/api/auth/login').send({ email, password }).expect(200);
  return client;
}

async function expectSearchResults(client, query, expectedCodes) {
  const response = await client.get(searchPath).query(query).expect(200);
  const events = response.body.events ?? response.body;
  expect(events.map(({ eventCode }) => eventCode).sort()).toEqual([...expectedCodes].sort());
}

describe('GET /api/events/search', () => {
  let client;
  let dateRange;

  beforeEach(async () => {
    dateRange = await seedEvents();
    client = await loginUser();
  });

  test('rejects an anonymous search with 401 and allows the same search after login', async () => {
    const query = { name: 'indie' };
    await request(app).get(searchPath).query(query).expect(401);
    await expectSearchResults(client, query, ['INDIE-NIGHT']);
  });

  test('matches a partial name regardless of case', async () => {
    await expectSearchResults(client, { name: 'jAzZ' }, [
      'JAZZ-CITY', 'JAZZ-SUNSET', 'JAZZ-THEORY', 'JAZZ-UPTOWN',
      'JAZZ-EARLY', 'JAZZ-LATE', 'JAZZ-PREMIUM', 'JAZZ-BUDGET',
    ]);
  });

  test('matches a partial venue regardless of case', async () => {
    await expectSearchResults(client, { venue: 'rIvErSiDe' }, [
      'JAZZ-CITY', 'JAZZ-SUNSET', 'JAZZ-THEORY', 'INDIE-NIGHT',
      'JAZZ-EARLY', 'JAZZ-LATE', 'JAZZ-PREMIUM', 'JAZZ-BUDGET',
    ]);
  });

  test('filters by category', async () => {
    await expectSearchResults(client, { category: 'conference' }, ['JAZZ-THEORY']);
  });

  test('includes both date boundaries and excludes events outside the range', async () => {
    await expectSearchResults(client, dateRange, [
      'JAZZ-CITY', 'JAZZ-SUNSET', 'JAZZ-THEORY', 'INDIE-NIGHT', 'JAZZ-UPTOWN', 'JAZZ-PREMIUM', 'JAZZ-BUDGET',
    ]);
  });

  test('includes both decimal price boundaries and excludes prices outside the range', async () => {
    await expectSearchResults(client, { minPrice: '25.50', maxPrice: '50.25' }, [
      'JAZZ-CITY', 'JAZZ-SUNSET', 'JAZZ-THEORY', 'INDIE-NIGHT', 'JAZZ-UPTOWN', 'JAZZ-EARLY', 'JAZZ-LATE',
    ]);
  });

  test('returns only events that match every supplied filter', async () => {
    await expectSearchResults(client, {
      name: 'jAzZ',
      venue: 'rIvErSiDe',
      category: 'concert',
      ...dateRange,
      minPrice: '25.50',
      maxPrice: '45.00',
    }, ['JAZZ-CITY']);
  });

  test.each([
    ['minPrice', 'not-a-number'],
    ['maxPrice', 'not-a-number'],
    ['minPrice', '-1'],
    ['maxPrice', '-1'],
    ['startDate', 'not-a-date'],
    ['endDate', 'not-a-date'],
  ])('rejects %s=%s with a field-specific 400', async (field, value) => {
    const response = await client.get(searchPath).query({ [field]: value }).expect(400);
    expect(response.body.error).toContain(field);
  });
});
