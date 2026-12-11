import { apiRequest } from './client.js';

export async function getEvents(signal) {
  const { events } = await apiRequest('/events', { signal });
  return events;
}

export async function searchEvents(query, signal) {
  const { events } = await apiRequest('/events/search?' + query, { signal });
  return events;
}

export async function bookEvent(eventId, tickets) {
  const { booking } = await apiRequest('/events/' + eventId + '/book', {
    method: 'POST',
    body: { tickets },
  });
  return booking;
}

export async function createEvent(details) {
  const { event } = await apiRequest('/events', { method: 'POST', body: details });
  return event;
}

export async function updateEvent(eventId, details) {
  const { event } = await apiRequest('/events/' + eventId, { method: 'PUT', body: details });
  return event;
}

export function deleteEvent(eventId) {
  return apiRequest('/events/' + eventId, { method: 'DELETE' });
}

export async function addSeats(eventId, seats) {
  const { event } = await apiRequest('/events/' + eventId + '/add-seats', { method: 'POST', body: { seats } });
  return event;
}
