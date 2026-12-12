const eventRepository = require('../repositories/eventRepository');
const bookingRepository = require('../repositories/bookingRepository');
const AppError = require('../utils/AppError');
const withTransaction = require('../db/withTransaction');
const { registrationDateIssues } = require('../validators/eventValidator');

function listUpcomingEvents() {
  return eventRepository.listUpcomingEvents();
}

function searchEvents(filters) {
  return eventRepository.searchEvents(filters);
}

async function saveEvent(event, persist) {
  const eventCode = event.eventCode.trim().toUpperCase();

  try {
    return await persist({ ...event, eventCode });
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'idx_events_code_lower') {
      throw new AppError('Event code is already in use', 409);
    }
    throw error;
  }
}

function createEvent(event) {
  return saveEvent(event, eventRepository.createEvent);
}

async function updateEvent(id, event) {
  return withTransaction(async (client) => {
    const current = await eventRepository.getById(id, client);
    if (!current) {
      throw new AppError('Event not found', 404);
    }
    const issues = registrationDateIssues({ ...current, ...event });
    if (issues.length) {
      throw new AppError(issues.map(({ path, message }) => path[0] + ': ' + message).join('; '), 400);
    }
    return saveEvent(event, (normalized) => eventRepository.updateEvent(id, normalized, client));
  });
}

async function rejectConfirmedBookings(id) {
  if (await bookingRepository.hasConfirmedBookings(id)) {
    throw new AppError('Cannot delete an event with active confirmed bookings', 409);
  }
}

async function deleteEvent(id) {
  await rejectConfirmedBookings(id);

  let deleted;
  try {
    deleted = await eventRepository.deleteEvent(id);
  } catch (error) {
    if ((error.code === '23001' || error.code === '23503') && error.constraint === 'bookings_event_id_fkey') {
      // The foreign key also catches a booking committed after the first check.
      await rejectConfirmedBookings(id);
      throw new AppError('Cannot delete an event with existing bookings', 409);
    }
    throw error;
  }

  if (!deleted) {
    throw new AppError('Event not found', 404);
  }
}

module.exports = { listUpcomingEvents, searchEvents, createEvent, updateEvent, deleteEvent };
