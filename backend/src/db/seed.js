const fs = require('node:fs/promises');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const pool = require('./pool');

const demoUsers = [
  { name: 'Demo Admin', email: 'admin@example.com', password: 'DemoAdmin123!', role: 'ADMIN' },
  { name: 'Demo User', email: 'user@example.com', password: 'DemoUser123!', role: 'USER' },
];

const demoEvents = [
  ['DEMO-JAZZ', 'Riverside Jazz Night', 'Riverfront Pavilion', 'concert', 7, '35.00', 120],
  ['DEMO-DEV', 'Developer Summit', 'City Convention Center', 'conference', 14, '89.50', 250],
  ['DEMO-CUP', 'City Football Cup', 'Central Stadium', 'sports', 21, '22.00', 400],
  ['DEMO-STAGE', 'A Night of One-Act Plays', 'Oak Street Theatre', 'theatre', 28, '28.00', 90],
  ['DEMO-ACOUSTIC', 'Acoustic Sessions', 'Garden Amphitheatre', 'concert', 35, '18.75', 60],
  ['DEMO-MARATHON', 'Lakeside Marathon', 'Lakeside Park', 'sports', 42, '15.00', 300],
];

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo data can only be seeded outside production');
  }

  const schema = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);

  const users = await Promise.all(demoUsers.map(async ({ name, email, password, role }) => (
    [name, email, await bcrypt.hash(password, 12), role]
  )));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const values of users) {
      await client.query(
        `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO NOTHING`,
        values,
      );
    }

    for (const values of demoEvents) {
      await client.query(
        `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
         VALUES ($1, $2, $3, $4, NOW() + $5::integer * INTERVAL '1 day', $6, $7)
         ON CONFLICT ((LOWER(event_code))) DO NOTHING`,
        values,
      );
    }

    await client.query('COMMIT');
    console.log('Demo seed complete');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

seed().finally(() => pool.end()).catch((error) => {
  console.error('Demo seed failed:', error.message);
  process.exitCode = 1;
});
