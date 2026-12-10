const fs = require('node:fs/promises');
const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
  || 'postgresql://postgres:postgres@127.0.0.1:5432/event_booking_test';
process.env.JWT_SECRET = 'jest-only-secret';

const pool = require('../src/db/pool');

beforeAll(async () => {
  const { rows: [database] } = await pool.query('SELECT current_database() AS name');

  if (database.name !== 'event_booking_test') {
    throw new Error('Jest requires the event_booking_test database');
  }

  const schema = await fs.readFile(path.resolve(__dirname, '../src/db/schema.sql'), 'utf8');
  await pool.query(schema);
});

beforeEach(async () => {
  await pool.query('TRUNCATE bookings, events, users RESTART IDENTITY');
});

afterAll(async () => {
  await pool.end();
});
