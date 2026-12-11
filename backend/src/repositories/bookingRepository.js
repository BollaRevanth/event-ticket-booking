const pool = require('../db/pool');

async function createBooking(client, { userId, eventId, tickets, ticketPrice }) {
  const { rows: [booking] } = await client.query(
    `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
     VALUES ($3, $4, $1::integer, ($1::integer * $2::numeric), 'confirmed')
     RETURNING id, user_id AS "userId", event_id AS "eventId", tickets,
               total_price AS "totalPrice", booked_at AS "bookedAt", status`,
    [tickets, ticketPrice, userId, eventId],
  );
  return booking;
}

async function hasConfirmedBookings(eventId) {
  const { rows: [{ has_confirmed_bookings: hasBookings }] } = await pool.query(
    `SELECT EXISTS (
       SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed'
     ) AS has_confirmed_bookings`,
    [eventId],
  );
  return hasBookings;
}

module.exports = { createBooking, hasConfirmedBookings };
