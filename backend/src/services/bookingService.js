const withTransaction = require('../db/withTransaction');
const bookingRepository = require('../repositories/bookingRepository');
const eventRepository = require('../repositories/eventRepository');
const AppError = require('../utils/AppError');

const EVENT_STARTED_MESSAGE = 'Cannot cancel a booking after the event has started';
const SEAT_LIMIT_MESSAGE = 'Seat count exceeds the supported limit';

function translateRangeError(error, message) {
  return error.code === '22003' ? new AppError(message, 400) : error;
}

async function addSeats(eventId, seats) {
  try {
    const event = await eventRepository.addSeats(eventId, seats);
    if (!event) {
      throw new AppError('Event not found', 404);
    }
    return event;
  } catch (error) {
    throw translateRangeError(error, SEAT_LIMIT_MESSAGE);
  }
}

async function bookingRejection(client, eventId) {
  const event = await eventRepository.findBookingState(client, eventId);
  if (!event) {
    return new AppError('Event not found', 404);
  }
  if (event.started) {
    return new AppError('Cannot book tickets for a past event', 400);
  }
  if (event.notOpen) {
    return new AppError('Ticket sales have not opened yet', 400);
  }
  if (event.closed) {
    return new AppError('Registration for this event has closed', 400);
  }
  return new AppError('Not enough seats available', 400);
}

async function bookTickets(eventId, userId, tickets) {
  try {
    return await withTransaction(async (client) => {
      const event = await eventRepository.reserveSeats(client, eventId, tickets);
      if (!event) {
        throw await bookingRejection(client, eventId);
      }

      return bookingRepository.createBooking(client, {
        userId, eventId, tickets, ticketPrice: event.ticketPrice,
      });
    });
  } catch (error) {
    throw translateRangeError(error, 'Booking total exceeds the supported amount');
  }
}

function listUserBookings(userId) {
  return bookingRepository.listUserBookings(userId);
}

function validateCancellation(booking, userId) {
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }
  if (booking.userId !== userId) {
    throw new AppError('You can only cancel your own bookings', 403);
  }
  if (booking.status === 'cancelled') {
    throw new AppError('Booking is already cancelled', 400);
  }
  if (!booking.upcoming) {
    throw new AppError(EVENT_STARTED_MESSAGE, 400);
  }
}

async function cancelBooking(bookingId, userId) {
  try {
    return await withTransaction(async (client) => {
      const booking = await bookingRepository.lockBookingForCancellation(client, bookingId);
      validateCancellation(booking, userId);

      const cancelled = await bookingRepository.markCancelled(client, bookingId);
      const restored = await eventRepository.restoreSeats(client, booking.eventId, booking.tickets);
      if (!restored) {
        throw new AppError(EVENT_STARTED_MESSAGE, 400);
      }
      return cancelled;
    });
  } catch (error) {
    throw translateRangeError(error, SEAT_LIMIT_MESSAGE);
  }
}

module.exports = { addSeats, bookTickets, listUserBookings, cancelBooking };
