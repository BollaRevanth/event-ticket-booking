const eventRepository = require('../repositories/eventRepository');
const AppError = require('../utils/AppError');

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
  const updated = await saveEvent(event, (normalized) => eventRepository.updateEvent(id, normalized));

  if (!updated) {
    throw new AppError('Event not found', 404);
  }
  return updated;
}

async function deleteEvent(id) {
  let deleted;
  try {
    deleted = await eventRepository.deleteEvent(id);
  } catch (error) {
    if ((error.code === '23001' || error.code === '23503') && error.constraint === 'bookings_event_id_fkey') {
      throw new AppError('Cannot delete an event with existing bookings', 409);
    }
    throw error;
  }

  if (!deleted) {
    throw new AppError('Event not found', 404);
  }
}

module.exports = { listUpcomingEvents, searchEvents, createEvent, updateEvent, deleteEvent };
