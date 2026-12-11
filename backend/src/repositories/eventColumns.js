const eventDetailsColumns = `e.event_code AS "eventCode", e.name, e.venue, e.category,
  e.event_date AS "eventDate"`;

const eventColumns = `e.id, ${eventDetailsColumns}, e.ticket_price AS "ticketPrice",
  e.seats_available AS "seatsAvailable", e.created_at AS "createdAt"`;

module.exports = { eventDetailsColumns, eventColumns };
