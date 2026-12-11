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
