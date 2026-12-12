const MAX_SEATS = 2_147_483_647;
const MAX_TICKET_PRICE = 99_999_999.99;

export const eventTextFields = [
  { name: 'eventCode', label: 'Event code', placeholder: 'CON-101' },
  { name: 'name', label: 'Event name', placeholder: 'City Jazz Night' },
  { name: 'venue', label: 'Venue', placeholder: 'Riverside Hall' },
  { name: 'category', label: 'Category', placeholder: 'Concert' },
];

export const registrationFields = [
  { name: 'bookingStartDate', label: 'Booking start date' },
  { name: 'bookingEndDate', label: 'Booking end date' },
];

export const artistFields = [
  { name: 'artistName', label: 'Artist name', maxLength: 150 },
  { name: 'artistRole', label: 'Artist role', maxLength: 100 },
  { name: 'artistImageUrl', label: 'Artist image URL', type: 'url' },
];

function localDateTime(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function imagePreviewUrl(value) {
  const url = value.trim();
  return /^https?:\/\//i.test(url) && URL.canParse(url) ? url : null;
}

function readLocalDate(value, original, { name, label }, errors, required = false) {
  if (!value && !required) return null;
  if (original && value === localDateTime(new Date(original))) return original;

  const date = new Date(value);
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ||
      !Number.isFinite(date.getTime()) || localDateTime(date) !== value) {
    errors[name] = 'Enter a valid ' + label.toLowerCase() + ' and time.';
    return null;
  }
  return date.toISOString();
}

function validateRegistrationDates(details, errors) {
  const event = Date.parse(details.eventDate);
  const start = Date.parse(details.bookingStartDate);
  const end = Date.parse(details.bookingEndDate);
  if (start >= end) errors.bookingStartDate = 'Booking must open before it closes.';
  if (end > event) errors.bookingEndDate = 'Booking must close at or before the event starts.';
  if (start >= event) errors.bookingStartDate ??= 'Booking must open before the event starts.';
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
    description: event?.description ?? '',
    imageUrl: event?.imageUrl ?? '',
    isFeatured: event?.isFeatured ?? false,
    artistName: event?.artistName ?? '',
    artistRole: event?.artistRole ?? '',
    artistImageUrl: event?.artistImageUrl ?? '',
    bookingStartDate: event?.bookingStartDate ? localDateTime(new Date(event.bookingStartDate)) : '',
    bookingEndDate: event?.bookingEndDate ? localDateTime(new Date(event.bookingEndDate)) : '',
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

  details.eventDate = readLocalDate(values.eventDate, event?.eventDate,
    { name: 'eventDate', label: 'Event date' }, errors, true);
  for (const field of registrationFields) {
    details[field.name] = readLocalDate(values[field.name], event?.[field.name], field, errors);
  }
  validateRegistrationDates(details, errors);

  details.isFeatured = values.isFeatured;
  details.description = values.description.trim() || null;
  for (const { name, label, maxLength } of artistFields.filter((field) => field.maxLength)) {
    details[name] = values[name].trim() || null;
    if (details[name]?.length > maxLength) errors[name] = label + ' must be at most ' + maxLength + ' characters.';
  }
  for (const name of ['imageUrl', 'artistImageUrl']) {
    details[name] = imagePreviewUrl(values[name]);
    if (values[name].trim() && !details[name]) errors[name] = 'Enter a valid HTTP or HTTPS URL.';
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
