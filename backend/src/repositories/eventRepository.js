const pool = require('../db/pool');
const { eventColumns } = require('./eventColumns');

const writeColumns = {
  eventCode: 'event_code', name: 'name', venue: 'venue', category: 'category', eventDate: 'event_date',
  ticketPrice: 'ticket_price', seatsAvailable: 'seats_available', description: 'description',
  imageUrl: 'image_url', isFeatured: 'is_featured', artistName: 'artist_name', artistRole: 'artist_role',
  artistImageUrl: 'artist_image_url', bookingStartDate: 'booking_start_date', bookingEndDate: 'booking_end_date',
};

function eventParameters(event) {
  return Object.entries(writeColumns)
    .filter(([key]) => event[key] !== undefined)
    .map(([key, column], index) => ({ column, value: event[key], placeholder: '$' + (index + 1) }));
}

function substringPattern(value) {
  return '%' + value.replace(/[\\%_]/g, '\\$&') + '%';
}

async function searchEvents({ name, venue, category, startDate, endDate, minPrice, maxPrice }) {
  const conditions = ['event_date > NOW()'];
  const values = [];

  function parameter(value) {
    values.push(value);
    return '$' + values.length;
  }

  if (name !== undefined) {
    conditions.push(`name ILIKE ${parameter(substringPattern(name))}`);
  }
  if (venue !== undefined) {
    conditions.push(`venue ILIKE ${parameter(substringPattern(venue))}`);
  }
  if (category !== undefined) {
    conditions.push(`LOWER(category) = LOWER(${parameter(category)})`);
  }
  if (startDate !== undefined) {
    conditions.push(`event_date >= ${parameter(startDate)}`);
  }
  if (endDate !== undefined) {
    conditions.push(`event_date <= ${parameter(endDate)}`);
  }
  if (minPrice !== undefined) {
    conditions.push(`ticket_price >= ${parameter(minPrice)}`);
  }
  if (maxPrice !== undefined) {
    conditions.push(`ticket_price <= ${parameter(maxPrice)}`);
  }

  const { rows } = await pool.query(
    `SELECT ${eventColumns} FROM events e WHERE ${conditions.join(' AND ')} ORDER BY event_date ASC, id ASC`,
    values,
  );
  return rows;
}

function listUpcomingEvents() {
  return searchEvents({});
}

async function getById(id, client) {
  const { rows: [event] } = await (client ?? pool).query(
    `SELECT ${eventColumns} FROM events e WHERE e.id = $1${client ? ' FOR UPDATE' : ''}`,
    [id],
  );
  return event;
}

async function createEvent(details) {
  const fields = eventParameters(details);
  const { rows: [event] } = await pool.query(
    `INSERT INTO events AS e (${fields.map(({ column }) => column).join(', ')})
     VALUES (${fields.map(({ placeholder }) => placeholder).join(', ')})
     RETURNING ${eventColumns}`,
    fields.map(({ value }) => value),
  );
  return event;
}

async function updateEvent(id, details, client = pool) {
  const fields = eventParameters(details);
  const { rows: [event] } = await client.query(
    `UPDATE events AS e
     SET ${fields.map(({ column, placeholder }) => column + ' = ' + placeholder).join(', ')}
     WHERE id = $${fields.length + 1}
     RETURNING ${eventColumns}`,
    [...fields.map(({ value }) => value), id],
  );
  return event;
}

async function deleteEvent(id) {
  const { rowCount } = await pool.query('DELETE FROM events WHERE id = $1', [id]);
  return rowCount > 0;
}

async function addSeats(id, seats) {
  const { rows: [event] } = await pool.query(
    `UPDATE events AS e SET seats_available = seats_available + $1
     WHERE id = $2 RETURNING ${eventColumns}`,
    [seats, id],
  );
  return event;
}

async function reserveSeats(client, id, tickets) {
  const { rows: [event] } = await client.query(
    `UPDATE events SET seats_available = seats_available - $1
     WHERE id = $2 AND seats_available >= $1 AND event_date > NOW()
       AND (booking_start_date IS NULL OR booking_start_date <= NOW())
       AND (booking_end_date IS NULL OR booking_end_date > NOW())
     RETURNING ticket_price AS "ticketPrice"`,
    [tickets, id],
  );
  return event;
}

async function findBookingState(client, id) {
  const { rows: [event] } = await client.query(
    `SELECT event_date <= NOW() AS started,
            booking_start_date > NOW() AS "notOpen", booking_end_date <= NOW() AS closed
     FROM events WHERE id = $1`,
    [id],
  );
  return event;
}

async function restoreSeats(client, id, tickets) {
  const { rowCount } = await client.query(
    `UPDATE events SET seats_available = seats_available + $1
     WHERE id = $2 AND event_date > NOW()`,
    [tickets, id],
  );
  return rowCount > 0;
}

module.exports = {
  listUpcomingEvents, searchEvents, getById, createEvent, updateEvent, deleteEvent,
  addSeats, reserveSeats, findBookingState, restoreSeats,
};
