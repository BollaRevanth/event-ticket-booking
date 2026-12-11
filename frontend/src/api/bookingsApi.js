import { apiRequest } from './client.js';

export async function getMyBookings({ signal }) {
  const { bookings } = await apiRequest('/bookings/me', { signal });
  return bookings;
}

export async function cancelBooking(bookingId) {
  const { booking } = await apiRequest('/bookings/' + bookingId + '/cancel', { method: 'POST' });
  return booking;
}
