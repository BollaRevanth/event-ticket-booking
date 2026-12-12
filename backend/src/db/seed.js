const fs = require('node:fs/promises');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const pool = require('./pool');
const withTransaction = require('./withTransaction');

const demoUsers = [
  { name: 'Demo Admin', email: 'admin@example.com', password: 'DemoAdmin123!', role: 'ADMIN' },
  { name: 'Demo User', email: 'user@example.com', password: 'DemoUser123!', role: 'USER' },
];

const demoEvents = [
  {
    code: 'DEMO-JAZZ', name: 'Riverside Jazz Night', venue: 'Riverfront Pavilion', category: 'Music',
    days: 7, salesOpenDays: -10, price: '35.00', seats: 120, featured: true,
    description: 'A riverside evening of live swing and modern jazz, with two sets from a four-piece band.',
    poster: '1493225457124-a3eb161ffa5f', artist: 'Maya Lane', role: 'Bandleader',
    portrait: '1534528741775-53994a69daeb',
  },
  {
    code: 'DEMO-DEV', name: 'Developer Summit', venue: 'City Convention Center', category: 'Tech',
    days: 14, salesOpenDays: -14, price: '89.50', seats: 250, featured: true,
    description: 'A day of practical talks and workshops on reliable systems, accessibility, and web performance.',
    poster: '1540575467063-178a50c2df87', artist: 'Leah Chen', role: 'Keynote speaker',
    portrait: '1531123897727-8f129e1688ce',
  },
  {
    code: 'DEMO-CUP', name: 'City Football Cup', venue: 'Central Stadium', category: 'Sports',
    days: 21, salesOpenDays: -8, price: '22.00', seats: 400,
    description: 'Watch the city league finalists compete for the cup, with an all-ages fan zone before kick-off.',
    poster: '1431324155629-1a6deb1dec8d', artist: 'Leo Carter', role: 'Match host',
    portrait: '1500648767791-00dcc994a43e',
  },
  {
    code: 'DEMO-STAGE', name: 'A Night of One-Act Plays', venue: 'Oak Street Theatre', category: 'Theater',
    days: 28, salesOpenDays: -9, price: '28.00', seats: 90, featured: true,
    description: 'Three original short plays move from comedy to drama, followed by a conversation with the cast.',
    poster: '1503095396549-807759245b35', artist: 'Nina Brooks', role: 'Director',
    portrait: '1580489944761-15a19d654956',
  },
  {
    code: 'DEMO-ACOUSTIC', name: 'Acoustic Sessions', venue: 'Garden Amphitheatre', category: 'Music',
    days: 35, salesOpenDays: -5, price: '18.75', seats: 60,
    description: 'Hear stripped-back folk and soul sets from independent artists in an outdoor garden amphitheatre.',
    poster: '1501612780327-45045538702b', artist: 'Owen Rivers', role: 'Singer-songwriter',
    portrait: '1504257432389-52343af06ae3',
  },
  {
    code: 'DEMO-MARATHON', name: 'Lakeside Marathon', venue: 'Lakeside Park', category: 'Sports',
    days: 42, salesOpenDays: -12, price: '15.00', seats: 300,
    description: 'A supported race around the lake with marked water stations and a community finish-line celebration.',
    poster: '1452626038306-9aae5e071dd3', artist: 'Sam Elliot', role: 'Race director',
    portrait: '1507003211169-0a1dd7228f2d',
  },
  {
    code: 'DEMO-COMEDY', name: 'Late Shift Comedy', venue: 'The Lantern Room', category: 'Comedy',
    days: 10, salesOpenDays: 3, price: '24.00', seats: 85, featured: true,
    description: 'A rotating line-up of local stand-up comics, capped by a headline set and an audience Q&A.',
    poster: '1516280440614-37939bbacd81', artist: 'Gabriel Reed', role: 'Headliner',
    portrait: '1500648767791-00dcc994a43e',
  },
  {
    code: 'DEMO-WEB', name: 'Designing for Everyone', venue: 'Foundry Workshop', category: 'Tech',
    days: 18, salesOpenDays: -4, price: '42.00', seats: 72,
    description: 'An accessible design workshop with hands-on exercises for keyboard, screen reader, and touch users.',
    poster: '1528605248644-14dd04022da1', artist: 'Avery James', role: 'Workshop lead',
    portrait: '1517841905240-472988babdf9',
  },
];

function unsplashPhoto(photo, crop) {
  return `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&${crop}`;
}

async function upsertDemoEvent(client, event) {
  await client.query(
    `INSERT INTO events AS e (
       event_code, name, venue, category, event_date, ticket_price, seats_available,
       description, image_url, is_featured, artist_name, artist_role, artist_image_url,
       booking_start_date, booking_end_date
     ) VALUES (
       $1, $2, $3, $4, NOW() + $5::integer * INTERVAL '1 day', $6, $7,
       $8, $9, $10, $11, $12, $13,
       NOW() + $14::integer * INTERVAL '1 day', NOW() + $5::integer * INTERVAL '1 day' - INTERVAL '6 hours'
     )
     ON CONFLICT ((LOWER(event_code))) DO UPDATE SET
       name = EXCLUDED.name, venue = EXCLUDED.venue, category = EXCLUDED.category,
       description = EXCLUDED.description, image_url = EXCLUDED.image_url, is_featured = EXCLUDED.is_featured,
       artist_name = EXCLUDED.artist_name, artist_role = EXCLUDED.artist_role, artist_image_url = EXCLUDED.artist_image_url,
       booking_start_date = CASE WHEN e.booking_start_date IS NULL AND e.booking_end_date IS NULL
         THEN e.event_date + (EXCLUDED.booking_start_date - EXCLUDED.event_date) ELSE e.booking_start_date END,
       booking_end_date = CASE WHEN e.booking_start_date IS NULL AND e.booking_end_date IS NULL
         THEN e.event_date + (EXCLUDED.booking_end_date - EXCLUDED.event_date) ELSE e.booking_end_date END`,
    [
      event.code, event.name, event.venue, event.category, event.days, event.price, event.seats,
      event.description, unsplashPhoto(event.poster, 'w=600&h=800&q=80'), event.featured ?? false, event.artist, event.role,
      unsplashPhoto(event.portrait, 'w=256&q=75'), event.salesOpenDays,
    ],
  );
}

async function seed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo data can only be seeded outside production');
  }

  const schema = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);

  const users = await Promise.all(demoUsers.map(async ({ name, email, password, role }) => (
    [name, email, await bcrypt.hash(password, 12), role]
  )));

  await withTransaction(async (client) => {
    for (const values of users) {
      await client.query(
        `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO NOTHING`,
        values,
      );
    }

    for (const event of demoEvents) {
      await upsertDemoEvent(client, event);
    }
  });
  console.log('Demo seed complete');
}

seed().finally(() => pool.end()).catch((error) => {
  console.error('Demo seed failed:', error.message);
  process.exitCode = 1;
});
