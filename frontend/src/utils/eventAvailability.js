import { formatDate, isUpcoming } from './display.js';

export default function eventAvailability(event, now = Date.now()) {
  if (!isUpcoming(event, now)) return { label: 'Event Started', reason: 'This event has already started.', tone: 'bg-stone-100 text-stone-800' };
  if (Date.parse(event.bookingStartDate) > now) {
    return { label: 'Opens Soon', reason: 'Ticket sales open ' + formatDate(event.bookingStartDate) + '.', tone: 'bg-amber-100 text-amber-950' };
  }
  if (Date.parse(event.bookingEndDate) <= now) {
    return { label: 'Registration Closed', reason: 'Registration for this event has closed.', tone: 'bg-stone-100 text-stone-800' };
  }
  if (event.seatsAvailable === 0) return { label: 'Sold Out', reason: 'This event is sold out.', tone: 'bg-red-100 text-red-900' };
  return { label: event.isFeatured ? 'Featured' : '', reason: '', tone: 'bg-orange-100 text-orange-950' };
}
