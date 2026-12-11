const pool = require('../db/pool');

const eventColumns = `id, event_code AS "eventCode", name, venue, category,
  event_date AS "eventDate", ticket_price AS "ticketPrice",
  seats_available AS "seatsAvailable", created_at AS "createdAt"`;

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
    `SELECT ${eventColumns} FROM events WHERE ${conditions.join(' AND ')} ORDER BY event_date ASC, id ASC`,
    values,
  );
  return rows;
}

function listUpcomingEvents() {
  return searchEvents({});
}

async function createEvent({ eventCode, name, venue, category, eventDate, ticketPrice, seatsAvailable }) {
  const { rows: [event] } = await pool.query(
    `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${eventColumns}`,
    [eventCode, name, venue, category, eventDate, ticketPrice, seatsAvailable],
  );
  return event;
}

async function updateEvent(id, { eventCode, name, venue, category, eventDate, ticketPrice, seatsAvailable }) {
  const { rows: [event] } = await pool.query(
    `UPDATE events
     SET event_code = $1, name = $2, venue = $3, category = $4,
         event_date = $5, ticket_price = $6, seats_available = $7
     WHERE id = $8
     RETURNING ${eventColumns}`,
    [eventCode, name, venue, category, eventDate, ticketPrice, seatsAvailable, id],
  );
  return event;
}

async function deleteEvent(id) {
  const { rowCount } = await pool.query('DELETE FROM events WHERE id = $1', [id]);
  return rowCount > 0;
}

async function addSeats(id, seats) {
  const { rows: [event] } = await pool.query(
    `UPDATE events SET seats_available = seats_available + $1
     WHERE id = $2 RETURNING ${eventColumns}`,
    [seats, id],
  );
  return event;
}

async function reserveSeats(client, id, tickets) {
  const { rows: [event] } = await client.query(
    `UPDATE events SET seats_available = seats_available - $1
     WHERE id = $2 AND seats_available >= $1 AND event_date > NOW()
     RETURNING *`,
    [tickets, id],
  );
  return event;
}

async function findBookingState(client, id) {
  const { rows: [event] } = await client.query(
    'SELECT event_date <= NOW() AS started FROM events WHERE id = $1',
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
  listUpcomingEvents, searchEvents, createEvent, updateEvent, deleteEvent,
  addSeats, reserveSeats, findBookingState, restoreSeats,
};
