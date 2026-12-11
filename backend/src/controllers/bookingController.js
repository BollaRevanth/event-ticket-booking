const bookingService = require('../services/bookingService');

async function addSeats(req, res) {
  const event = await bookingService.addSeats(req.params.id, req.body.seats);
  res.json({ event });
}

async function bookTickets(req, res) {
  const booking = await bookingService.bookTickets(req.params.id, req.user.id, req.body.tickets);
  res.status(201).json({ booking });
}

async function listMyBookings(req, res) {
  const bookings = await bookingService.listUserBookings(req.user.id);
  res.json({ bookings });
}

async function cancelBooking(req, res) {
  const booking = await bookingService.cancelBooking(req.params.id, req.user.id);
  res.json({ booking });
}

module.exports = { addSeats, bookTickets, listMyBookings, cancelBooking };
