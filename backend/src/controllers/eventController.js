const eventService = require('../services/eventService');

async function listEvents(req, res) {
  const events = await eventService.listUpcomingEvents();
  res.json({ events });
}

async function searchEvents(req, res) {
  const events = await eventService.searchEvents(req.query);
  res.json({ events });
}

async function createEvent(req, res) {
  const event = await eventService.createEvent(req.body);
  res.status(201).json({ event });
}

async function updateEvent(req, res) {
  const event = await eventService.updateEvent(req.params.id, req.body);
  res.json({ event });
}

async function deleteEvent(req, res) {
  await eventService.deleteEvent(req.params.id);
  res.json({ message: 'Event deleted' });
}

module.exports = { listEvents, searchEvents, createEvent, updateEvent, deleteEvent };
