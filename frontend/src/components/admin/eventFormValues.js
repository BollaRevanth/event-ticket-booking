const MAX_SEATS = 2_147_483_647;
const MAX_TICKET_PRICE = 99_999_999.99;

export const eventTextFields = [
  { name: 'eventCode', label: 'Event code', placeholder: 'CON-101' },
  { name: 'name', label: 'Event name', placeholder: 'City Jazz Night' },
  { name: 'venue', label: 'Venue', placeholder: 'Riverside Hall' },
  { name: 'category', label: 'Category', placeholder: 'Concert' },
];

function localDateTime(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function parseSeatCount(value) {
  const count = Number(value);
  return /^\d+$/.test(value) && count <= MAX_SEATS ? count : null;
}

export function normalizeEventCode(value) {
  return value.trim().toUpperCase();
}

export function initialEventValues(event) {
  return {
    eventCode: event?.eventCode ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? '',
    eventDate: event ? localDateTime(new Date(event.eventDate)) : '',
    ticketPrice: event ? String(event.ticketPrice) : '',
    seatsAvailable: event ? String(event.seatsAvailable) : '',
  };
}

export function readEventForm(values, event) {
  const errors = {};
  const details = {};

  for (const { name, label } of eventTextFields) {
    const value = name === 'eventCode' ? normalizeEventCode(values[name]) : values[name].trim();
    if (!value) errors[name] = label + ' is required.';
    details[name] = value;
  }

  const originalDate = event ? localDateTime(new Date(event.eventDate)) : '';
  const date = new Date(values.eventDate);
  if (event && values.eventDate === originalDate) {
    details.eventDate = event.eventDate;
  } else if (!/^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(values.eventDate) ||
             !Number.isFinite(date.getTime()) || localDateTime(date) !== values.eventDate) {
    errors.eventDate = 'Enter a valid event date and time.';
  } else {
    details.eventDate = date.toISOString();
  }

  const price = Number(values.ticketPrice);
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(values.ticketPrice) || price > MAX_TICKET_PRICE) {
    errors.ticketPrice = 'Enter a price from 0 to 99,999,999.99 with up to two decimal places.';
  }
  details.ticketPrice = price;

  details.seatsAvailable = parseSeatCount(values.seatsAvailable);
  if (details.seatsAvailable === null) {
    errors.seatsAvailable = 'Enter a whole number from 0 to 2,147,483,647.';
  }

  return { details, errors };
}
