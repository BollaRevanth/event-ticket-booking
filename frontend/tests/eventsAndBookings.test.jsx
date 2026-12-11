import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import App from '../src/App.jsx';

const concert = {
  id: 1,
  eventCode: 'CON-101',
  name: 'City Jazz Night',
  category: 'concert',
  venue: 'Riverside Hall',
  eventDate: '2099-12-17T19:00:00Z',
  ticketPrice: '19.99',
  seatsAvailable: 8,
};
const soldOut = { ...concert, id: 2, eventCode: 'CON-102', name: 'Sold-out Show', seatsAvailable: 0 };
const reservation = {
  id: 15,
  eventId: concert.id,
  eventCode: concert.eventCode,
  name: concert.name,
  category: concert.category,
  venue: concert.venue,
  eventDate: concert.eventDate,
  tickets: 2,
  totalPrice: '39.98',
  bookedAt: '2025-12-10T10:00:00Z',
  status: 'confirmed',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

function pendingResponse() {
  let resolve;
  const promise = new Promise((finish) => { resolve = finish; });
  return { promise, resolve };
}

function LocationProbe() {
  return <span data-testid="search-location" hidden>{useLocation().search}</span>;
}

function renderSignedIn(path, handlers) {
  vi.stubGlobal('fetch', vi.fn(async (input, options) => {
    const url = new URL(input, 'http://localhost');
    if (url.pathname === '/api/auth/me') return json({ user: { id: 1, name: 'Ada', role: 'USER' } });
    const handle = handlers[url.pathname];
    if (!handle) throw new Error('Unexpected request to ' + url.pathname);
    return handle(options, url.searchParams);
  }));
  render(<MemoryRouter initialEntries={[path]}><App /><LocationProbe /></MemoryRouter>);
}

function cardFor(name) {
  return within(screen.getByRole('heading', { name }).closest('article'));
}

test('loads upcoming events and disables booking for a sold-out event', async () => {
  const pending = pendingResponse();
  const getEvents = vi.fn(() => pending.promise);
  renderSignedIn('/events', { '/api/events': getEvents });

  expect(await screen.findByText('Loading events')).toBeInTheDocument();
  pending.resolve(json({ events: [concert, soldOut] }));
  expect(await screen.findByRole('heading', { name: concert.name })).toBeVisible();

  const card = cardFor(concert.name);
  expect(card.getByText('CON-101')).toBeVisible();
  expect(card.getByText('concert')).toBeVisible();
  expect(card.getByText('Riverside Hall')).toBeVisible();
  expect(card.getByText(/Dec 17, 2099/)).toBeVisible();
  expect(card.getByText('$19.99')).toBeVisible();
  expect(card.getByText('8 seats available')).toBeVisible();
  expect(card.getByRole('button', { name: /book tickets/i })).toBeEnabled();

  const unavailable = cardFor(soldOut.name);
  expect(unavailable.getByText('Sold Out')).toBeVisible();
  expect(unavailable.getByRole('button', { name: /book tickets/i })).toBeDisabled();
  expect(getEvents).toHaveBeenCalledWith(expect.objectContaining({ credentials: 'include' }), expect.any(URLSearchParams));
});

test('debounces URL filters, sends only populated filters to search, and clears them', async () => {
  const user = userEvent.setup();
  const searchResult = { ...concert, name: 'Riverside Jazz Festival' };
  const getEvents = vi.fn(() => json({ events: [concert] }));
  const search = vi.fn(() => json({ events: [searchResult] }));
  renderSignedIn('/events?utm=demo', { '/api/events': getEvents, '/api/events/search': search });
  await screen.findByRole('heading', { name: concert.name });

  fireEvent.change(screen.getByLabelText('Event name'), { target: { value: '  Jazz  ' } });
  fireEvent.change(screen.getByLabelText('Venue'), { target: { value: 'Riverside' } });
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Concert' } });
  fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2099-12-01' } });
  fireEvent.change(screen.getByLabelText('End date'), { target: { value: '2099-12-31' } });
  fireEvent.change(screen.getByLabelText('Min price'), { target: { value: '0' } });
  expect(search).not.toHaveBeenCalled();

  expect(await screen.findByRole('heading', { name: searchResult.name })).toBeVisible();
  expect(search).toHaveBeenCalledTimes(1);
  const [options, filters] = search.mock.calls[0];
  expect(options.credentials).toBe('include');
  expect(Object.fromEntries(filters)).toEqual({
    name: 'Jazz', venue: 'Riverside', category: 'Concert',
    startDate: '2099-12-01', endDate: '2099-12-31', minPrice: '0',
  });
  expect(new URLSearchParams(screen.getByTestId('search-location').textContent).get('name')).toBe('  Jazz  ');

  await user.click(screen.getByRole('button', { name: 'Clear Filters' }));
  expect(await screen.findByRole('heading', { name: concert.name })).toBeVisible();
  expect(screen.getByLabelText('Event name')).toHaveValue('');
  expect(screen.getByTestId('search-location')).toBeEmptyDOMElement();
  await waitFor(() => expect(getEvents).toHaveBeenCalledTimes(2));
});

test('validates the ticket count and updates seats before the inventory refresh completes', async () => {
  const user = userEvent.setup();
  const refresh = pendingResponse();
  const getEvents = vi.fn().mockResolvedValueOnce(json({ events: [concert] })).mockReturnValue(refresh.promise);
  const book = vi.fn(() => json({ booking: reservation }, 201));
  renderSignedIn('/events', { '/api/events': getEvents, '/api/events/1/book': book });

  await user.click(await screen.findByRole('button', { name: /book tickets for city jazz night/i }));
  const dialog = within(screen.getByRole('dialog', { name: 'Book tickets' }));
  const count = dialog.getByLabelText('Number of tickets');
  fireEvent.change(count, { target: { value: '1.5' } });
  await user.click(dialog.getByRole('button', { name: 'Confirm booking' }));
  expect(dialog.getByRole('alert')).toHaveTextContent('Enter a whole number from 1 to 8.');
  expect(book).not.toHaveBeenCalled();

  fireEvent.change(count, { target: { value: '2' } });
  expect(dialog.getByText('$39.98')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Confirm booking' }));

  expect(book).toHaveBeenCalledWith(expect.objectContaining({
    method: 'POST', credentials: 'include', body: JSON.stringify({ tickets: 2 }),
  }), expect.any(URLSearchParams));
  expect(await screen.findByText('Booking confirmed')).toBeVisible();
  expect(screen.getByText('6 seats available')).toBeVisible();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await waitFor(() => expect(getEvents).toHaveBeenCalledTimes(2));
  refresh.resolve(json({ events: [{ ...concert, seatsAvailable: 5 }] }));
  expect(await screen.findByText('Only 5 seats left')).toBeVisible();
});

test('shows the backend booking error and refreshes inventory when the last seats sell', async () => {
  const user = userEvent.setup();
  const getEvents = vi.fn()
    .mockResolvedValueOnce(json({ events: [concert] }))
    .mockImplementation(() => json({ events: [{ ...concert, seatsAvailable: 0 }] }));
  const book = vi.fn(() => json({ error: 'Not enough seats available' }, 400));
  renderSignedIn('/events', { '/api/events': getEvents, '/api/events/1/book': book });

  await user.click(await screen.findByRole('button', { name: /book tickets for city jazz night/i }));
  const dialog = within(screen.getByRole('dialog'));
  await user.click(dialog.getByRole('button', { name: 'Confirm booking' }));

  expect(await dialog.findByRole('alert')).toHaveTextContent('Not enough seats available');
  await waitFor(() => expect(dialog.getByRole('button', { name: 'Confirm booking' })).toBeDisabled());
  await user.click(dialog.getByRole('button', { name: 'Close dialog' }));
  expect(cardFor(concert.name).getByText('Sold Out')).toBeVisible();
  expect(screen.queryByText('Booking confirmed')).not.toBeInTheDocument();
});

test('shows booking details and marks a confirmed upcoming booking cancelled after confirmation', async () => {
  const user = userEvent.setup();
  const past = { ...reservation, id: 16, name: 'Past Concert', eventDate: '2020-12-17T19:00:00Z' };
  const cancelled = { ...reservation, id: 17, name: 'Cancelled Concert', status: 'cancelled' };
  const updated = { ...reservation, status: 'cancelled' };
  const pending = pendingResponse();
  const getBookings = vi.fn()
    .mockResolvedValueOnce(json({ bookings: [reservation, past, cancelled] }))
    .mockImplementation(() => json({ bookings: [updated, past, cancelled] }));
  const cancel = vi.fn(() => pending.promise);
  renderSignedIn('/bookings', { '/api/bookings/me': getBookings, '/api/bookings/15/cancel': cancel });

  await screen.findByRole('heading', { name: concert.name });
  const card = cardFor(concert.name);
  expect(card.getByText('CON-101')).toBeVisible();
  expect(card.getByText('concert')).toBeVisible();
  expect(card.getByText('Riverside Hall')).toBeVisible();
  expect(card.getByText(/Dec 17, 2099/)).toBeVisible();
  expect(card.getByText(/2 tickets/)).toHaveTextContent('$39.98');
  expect(card.getByText(/Dec 10, 2025/)).toBeVisible();
  expect(card.getByText('Confirmed')).toBeVisible();
  expect(cardFor(past.name).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  expect(cardFor(cancelled.name).getByText('Cancelled')).toBeVisible();
  expect(cardFor(cancelled.name).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();

  await user.click(card.getByRole('button', { name: /cancel booking/i }));
  const dialog = within(screen.getByRole('dialog', { name: 'Cancel this booking?' }));
  expect(cancel).not.toHaveBeenCalled();
  await user.click(dialog.getByRole('button', { name: 'Confirm cancellation' }));
  expect(dialog.getByRole('button', { name: 'Cancelling…' })).toBeDisabled();
  expect(cancel).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', credentials: 'include' }), expect.any(URLSearchParams));
  pending.resolve(json({ booking: { id: reservation.id, status: 'cancelled' } }));

  expect(await screen.findByText('Booking cancelled')).toBeVisible();
  expect(cardFor(concert.name).getByText('Cancelled')).toBeVisible();
  expect(cardFor(concert.name).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  await waitFor(() => expect(getBookings).toHaveBeenCalledTimes(2));
});

test('keeps the booking confirmed and displays the API message when cancellation is rejected', async () => {
  const user = userEvent.setup();
  renderSignedIn('/bookings', {
    '/api/bookings/me': () => json({ bookings: [reservation] }),
    '/api/bookings/15/cancel': () => json({ error: 'This booking could not be cancelled' }, 400),
  });

  await user.click(await screen.findByRole('button', { name: /cancel booking for city jazz night/i }));
  const dialog = within(screen.getByRole('dialog'));
  await user.click(dialog.getByRole('button', { name: 'Confirm cancellation' }));
  expect(await dialog.findByRole('alert')).toHaveTextContent('This booking could not be cancelled');
  await user.click(dialog.getByRole('button', { name: 'Keep booking' }));
  expect(cardFor(concert.name).getByText('Confirmed')).toBeVisible();
  expect(screen.queryByText('Booking cancelled')).not.toBeInTheDocument();
});

test.each([
  ['/events', '/api/events', 'events', 'No upcoming events'],
  ['/bookings', '/api/bookings/me', 'bookings', 'No bookings yet'],
])('offers a retry on %s and shows the empty state when no items are returned', async (path, endpoint, key, empty) => {
  const user = userEvent.setup();
  const load = vi.fn()
    .mockResolvedValueOnce(json({ error: 'Try again shortly' }, 503))
    .mockResolvedValueOnce(json({ [key]: [] }));
  renderSignedIn(path, { [endpoint]: load });

  expect(await screen.findByRole('alert')).toHaveTextContent('Try again shortly');
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading', { name: empty })).toBeVisible();
});
