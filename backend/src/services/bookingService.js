const pool = require('../db/pool');
const bookingRepository = require('../repositories/bookingRepository');
const eventRepository = require('../repositories/eventRepository');
const AppError = require('../utils/AppError');

async function addSeats(eventId, seats) {
  let event;
  try {
    event = await eventRepository.addSeats(eventId, seats);
  } catch (error) {
    if (error.code === '22003') {
      throw new AppError('Seat count exceeds the supported limit', 400);
    }
    throw error;
  }

  if (!event) {
    throw new AppError('Event not found', 404);
  }
  return event;
}

async function bookingRejection(client, eventId) {
  const event = await eventRepository.findBookingState(client, eventId);
  if (!event) {
    return new AppError('Event not found', 404);
  }
  if (event.started) {
    return new AppError('Cannot book tickets for an event that has already started', 400);
  }
  return new AppError('Not enough seats available', 400);
}

async function bookTickets(eventId, userId, tickets) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const event = await eventRepository.reserveSeats(client, eventId, tickets);
    if (!event) {
      throw await bookingRejection(client, eventId);
    }

    const booking = await bookingRepository.createBooking(client, {
      userId, eventId, tickets, ticketPrice: event.ticket_price,
    });

    await client.query('COMMIT');
    return booking;
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '22003') {
      throw new AppError('Booking total exceeds the supported amount', 400);
    }
    throw error;
  } finally {
    client.release();
  }
}

module.exports = { addSeats, bookTickets };
