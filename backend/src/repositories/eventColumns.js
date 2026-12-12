const eventDetailsColumns = `e.event_code AS "eventCode", e.name, e.venue, e.category,
  e.event_date AS "eventDate"`;

const eventColumns = `e.id, ${eventDetailsColumns}, e.ticket_price AS "ticketPrice",
  e.seats_available AS "seatsAvailable", e.created_at AS "createdAt",
  e.description, e.image_url AS "imageUrl", e.is_featured AS "isFeatured",
  e.artist_name AS "artistName", e.artist_role AS "artistRole", e.artist_image_url AS "artistImageUrl",
  e.booking_start_date AS "bookingStartDate", e.booking_end_date AS "bookingEndDate"`;

module.exports = { eventDetailsColumns, eventColumns };
