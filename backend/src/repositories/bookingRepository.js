const pool = require('../db/pool');
const { eventDetailsColumns } = require('./eventColumns');

const bookingColumns = `b.id, b.user_id AS "userId", b.event_id AS "eventId", b.tickets,
  b.total_price AS "totalPrice", b.booked_at AS "bookedAt", b.status`;

async function createBooking(client, { userId, eventId, tickets, ticketPrice }) {
  const { rows: [booking] } = await client.query(
    `INSERT INTO bookings AS b (user_id, event_id, tickets, total_price, status)
     VALUES ($3, $4, $1::integer, ($1::integer * $2::numeric), 'confirmed')
     RETURNING ${bookingColumns}`,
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

async function listUserBookings(userId) {
  const { rows } = await pool.query(
    `SELECT ${bookingColumns}, ${eventDetailsColumns}
     FROM bookings b JOIN events e ON e.id = b.event_id
     WHERE b.user_id = $1
     ORDER BY b.booked_at DESC, b.id DESC`,
    [userId],
  );
  return rows;
}

async function lockBookingForCancellation(client, bookingId) {
  const { rows: [booking] } = await client.query(
    `SELECT b.user_id AS "userId", b.event_id AS "eventId", b.tickets, b.status,
            e.event_date > NOW() AS upcoming
     FROM bookings b JOIN events e ON e.id = b.event_id
     WHERE b.id = $1
     FOR UPDATE OF b`,
    [bookingId],
  );
  return booking;
}

async function markCancelled(client, bookingId) {
  const { rows: [booking] } = await client.query(
    `UPDATE bookings AS b SET status = 'cancelled' WHERE b.id = $1
     RETURNING ${bookingColumns}`,
    [bookingId],
  );
  return booking;
}

module.exports = {
  createBooking, hasConfirmedBookings, listUserBookings, lockBookingForCancellation, markCancelled,
};
