const pool = require('../db/pool');

const eventColumns = `id, event_code AS "eventCode", name, venue, category,
  event_date AS "eventDate", ticket_price AS "ticketPrice",
  seats_available AS "seatsAvailable", created_at AS "createdAt"`;

async function listUpcomingEvents() {
  const { rows } = await pool.query(
    `SELECT ${eventColumns} FROM events WHERE event_date > NOW() ORDER BY event_date ASC, id ASC`,
  );
  return rows;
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

module.exports = { listUpcomingEvents, createEvent, updateEvent, deleteEvent };
