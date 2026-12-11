const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const dateAndTime = new Intl.DateTimeFormat('en-US', {
  year: 'numeric', month: 'short', day: 'numeric',
  hour: 'numeric', minute: '2-digit', timeZone: 'UTC', timeZoneName: 'short',
});

export function formatMoney(value) {
  return currency.format(value);
}

export function formatDate(value) {
  return dateAndTime.format(new Date(value));
}

export function isUpcoming(event, now = Date.now()) {
  return Date.parse(event.eventDate) > now;
}

export function ticketLabel(tickets) {
  return tickets === 1 ? '1 ticket' : tickets + ' tickets';
}
