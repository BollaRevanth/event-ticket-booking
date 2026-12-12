import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import App from '../src/App.jsx';

const concert = {
  id: 1,
  eventCode: 'CON-101',
  name: 'City Jazz Night',
  venue: 'Riverside Hall',
  category: 'concert',
  eventDate: '2099-12-21T19:35:37.125Z',
  ticketPrice: '19.99',
  seatsAvailable: 12,
  description: 'A night of acoustic jazz.',
  imageUrl: 'https://example.com/jazz.jpg',
  isFeatured: true,
  artistName: 'Maya Reed',
  artistRole: 'Pianist',
  artistImageUrl: 'https://example.com/maya.jpg',
  bookingStartDate: '2099-12-01T12:00:30.125Z',
  bookingEndDate: '2099-12-20T20:00:15.125Z',
};
const conference = { ...concert, id: 2, eventCode: 'DEV-201', name: 'Developer Summit', category: 'conference' };
const quartetDetails = {
  description: 'An evening of chamber jazz.',
  imageUrl: 'https://example.com/quartet.jpg',
  isFeatured: true,
  artistName: 'Jordan Lee',
  artistRole: 'Bandleader',
  artistImageUrl: 'https://example.com/jordan.jpg',
  bookingStartDate: new Date(2099, 11, 1, 9).toISOString(),
  bookingEndDate: new Date(2099, 11, 17, 18).toISOString(),
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

function renderDashboard({ role = 'ADMIN', handlers = {} } = {}) {
  vi.stubGlobal('fetch', vi.fn(async (path, options) => {
    if (path === '/api/auth/me') return json({ user: { id: 1, name: 'Ada', role } });
    const request = (options.method || 'GET') + ' ' + path;
    if (handlers[request]) return handlers[request](options);
    if (request === 'GET /api/events') return json({ events: [concert] });
    throw new Error('Unexpected request: ' + request);
  }));
  render(<MemoryRouter initialEntries={['/admin']}><App /></MemoryRouter>);
}

function rowFor(name) {
  return within(screen.getByRole('heading', { name }).closest('li'));
}

async function openCreate(user) {
  await screen.findByRole('heading', { name: 'Admin Dashboard' });
  const trigger = screen.getByRole('button', { name: 'Create event' });
  await waitFor(() => expect(trigger).toBeEnabled());
  await user.click(trigger);
  return within(screen.getByRole('dialog', { name: 'Create event' }));
}

function localInputValue(date) {
  const pad = (value) => String(value).padStart(2, '0');
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  return day + 'T' + [pad(date.getHours()), pad(date.getMinutes())].join(':');
}

function fillEventForm(dialog) {
  const fields = {
    'Event code': '  con-102  ',
    'Event name': '  Evening Quartet  ',
    Venue: '  Main Hall  ',
    Category: ' concert ',
    'Event date and time': '2099-12-18T16:45',
    'Ticket price': '25.50',
    'Seats available': '15',
  };
  for (const [label, value] of Object.entries(fields)) {
    fireEvent.change(dialog.getByLabelText(label), { target: { value } });
  }
}

test('redirects a regular user away from the admin dashboard', async () => {
  renderDashboard({ role: 'USER' });

  expect(await screen.findByRole('heading', { name: 'Events' })).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Admin Dashboard' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Create event' })).not.toBeInTheDocument();
});

test('creates an event with a live poster preview, artist details and a registration window', async () => {
  const user = userEvent.setup();
  let finishRefresh;
  const refresh = new Promise((resolve) => { finishRefresh = resolve; });
  const getEvents = vi.fn().mockResolvedValueOnce(json({ events: [concert] })).mockReturnValue(refresh);
  const saved = {
    id: 3, eventCode: 'CON-102', name: 'Evening Quartet', venue: 'Main Hall',
    category: 'concert', eventDate: new Date(2099, 11, 18, 16, 45).toISOString(), ticketPrice: '25.50', seatsAvailable: 15,
    ...quartetDetails,
  };
  const create = vi.fn(() => json({ event: saved }, 201));
  renderDashboard({ handlers: { 'GET /api/events': getEvents, 'POST /api/events': create } });
  const dialog = await openCreate(user);

  await user.click(dialog.getByRole('button', { name: 'Create event' }));
  expect(dialog.getByLabelText('Event code')).toHaveAccessibleDescription('Event code is required.');
  expect(dialog.getByLabelText('Event date and time')).toHaveAccessibleDescription('Enter a valid event date and time.');
  expect(create).not.toHaveBeenCalled();
  fillEventForm(dialog);
  const metadata = {
    Description: quartetDetails.description,
    'Poster image URL': quartetDetails.imageUrl,
    'Artist name': quartetDetails.artistName,
    'Artist role': quartetDetails.artistRole,
    'Artist image URL': quartetDetails.artistImageUrl,
    'Booking start date': '2099-12-01T09:00',
    'Booking end date': '2099-12-17T18:00',
  };
  for (const [label, value] of Object.entries(metadata)) {
    fireEvent.change(dialog.getByLabelText(label), { target: { value } });
  }
  await user.click(dialog.getByRole('checkbox', { name: 'Promote in Hero Banner' }));
  expect(dialog.getByRole('figure', { name: 'Poster preview' }).querySelector('img')).toHaveAttribute('src', saved.imageUrl);
  expect(dialog.getByText('Saved as CON-102')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Create event' }));

  expect(create).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', credentials: 'include' }));
  expect(JSON.parse(create.mock.calls[0][0].body)).toEqual({
    eventCode: 'CON-102', name: 'Evening Quartet', venue: 'Main Hall', category: 'concert',
    eventDate: saved.eventDate, ticketPrice: 25.5, seatsAvailable: 15,
    ...quartetDetails,
  });
  await screen.findByRole('heading', { name: saved.name });
  const row = rowFor(saved.name);
  expect(row.getByText(saved.eventCode)).toBeVisible();
  expect(row.getByText('$25.50')).toBeVisible();
  expect(row.getByText('15')).toBeVisible();
  expect(row.getByText('Featured')).toBeVisible();
  expect(row.getByText('Upcoming')).toBeVisible();
  expect(row.getByText(saved.name).closest('li').querySelector('img')).toHaveAttribute('src', saved.imageUrl);
  expect(screen.getByText('Event created')).toBeVisible();
  await waitFor(() => expect(getEvents).toHaveBeenCalledTimes(2));
  finishRefresh(json({ events: [saved, concert] }));
});

test('prefills event metadata and edits or clears optional fields while preserving unchanged timestamp precision', async () => {
  const user = userEvent.setup();
  let current = concert;
  const update = vi.fn(({ body }) => {
    current = { ...concert, ...JSON.parse(body) };
    return json({ event: current });
  });
  renderDashboard({ handlers: {
    'GET /api/events': () => json({ events: [current] }),
    'PUT /api/events/1': update,
  } });
  await screen.findByRole('heading', { name: concert.name });
  await user.click(rowFor(concert.name).getByRole('button', { name: 'Edit' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Edit event' }));

  expect(dialog.getByLabelText('Event code')).toHaveValue(concert.eventCode);
  expect(dialog.getByLabelText('Event date and time')).toHaveValue(localInputValue(new Date(concert.eventDate)));
  expect(dialog.getByLabelText('Venue')).toHaveValue(concert.venue);
  expect(dialog.getByLabelText('Category')).toHaveValue(concert.category);
  expect(dialog.getByLabelText('Ticket price')).toHaveValue(19.99);
  expect(dialog.getByLabelText('Seats available')).toHaveValue(12);
  expect(dialog.getByLabelText('Description')).toHaveValue(concert.description);
  expect(dialog.getByLabelText('Poster image URL')).toHaveValue(concert.imageUrl);
  expect(dialog.getByLabelText('Artist name')).toHaveValue(concert.artistName);
  expect(dialog.getByLabelText('Artist role')).toHaveValue(concert.artistRole);
  expect(dialog.getByLabelText('Artist image URL')).toHaveValue(concert.artistImageUrl);
  expect(dialog.getByLabelText('Booking start date')).toHaveValue(localInputValue(new Date(concert.bookingStartDate)));
  expect(dialog.getByLabelText('Booking end date')).toHaveValue(localInputValue(new Date(concert.bookingEndDate)));
  const featured = dialog.getByRole('checkbox', { name: 'Promote in Hero Banner' });
  expect(featured).toBeChecked();
  await user.click(featured);
  const edits = {
    Description: 'A late-night acoustic set.',
    'Poster image URL': 'https://example.com/encore.jpg',
    'Artist name': 'Maya Reed Quartet',
    'Artist role': 'Headliner',
    'Artist image URL': '',
    'Booking end date': '2099-12-18T19:30',
  };
  for (const [label, value] of Object.entries(edits)) {
    fireEvent.change(dialog.getByLabelText(label), { target: { value } });
  }
  fireEvent.change(dialog.getByLabelText('Event name'), { target: { value: 'Jazz Night Encore' } });
  fireEvent.change(dialog.getByLabelText('Ticket price'), { target: { value: '22.50' } });
  await user.click(dialog.getByRole('button', { name: 'Save changes' }));

  expect(update).toHaveBeenCalledWith(expect.objectContaining({ method: 'PUT', credentials: 'include' }));
  expect(JSON.parse(update.mock.calls[0][0].body)).toMatchObject({
    eventDate: concert.eventDate, ticketPrice: 22.5, description: edits.Description,
    imageUrl: edits['Poster image URL'], isFeatured: false, artistName: edits['Artist name'],
    artistRole: edits['Artist role'], artistImageUrl: null, bookingStartDate: concert.bookingStartDate,
    bookingEndDate: new Date(2099, 11, 18, 19, 30).toISOString(),
  });
  expect(await screen.findByRole('heading', { name: current.name })).toBeVisible();
  expect(rowFor(current.name).getByText('$22.50')).toBeVisible();
  expect(rowFor(current.name).queryByText('Featured')).not.toBeInTheDocument();
});

test('blocks invalid image URLs and registration windows before calling the API', async () => {
  const user = userEvent.setup();
  const create = vi.fn();
  renderDashboard({ handlers: { 'POST /api/events': create } });
  const dialog = await openCreate(user);
  fillEventForm(dialog);
  const poster = dialog.getByLabelText('Poster image URL');
  const start = dialog.getByLabelText('Booking start date');
  const end = dialog.getByLabelText('Booking end date');
  const save = dialog.getByRole('button', { name: 'Create event' });

  fireEvent.change(poster, { target: { value: 'ftp://example.com/poster.jpg' } });
  fireEvent.change(start, { target: { value: '2099-12-21T10:00' } });
  fireEvent.change(end, { target: { value: '2099-12-20T10:00' } });
  await user.click(save);
  expect(dialog.queryByRole('figure', { name: 'Poster preview' })).not.toBeInTheDocument();
  expect(poster).toHaveAccessibleDescription('Enter a valid HTTP or HTTPS URL.');
  expect(start).toHaveAccessibleDescription('Booking must open before it closes.');
  expect(end).toHaveAccessibleDescription('Booking must close at or before the event starts.');
  fireEvent.change(end, { target: { value: '' } });
  await user.click(save);
  expect(start).toHaveAccessibleDescription('Booking must open before the event starts.');
  expect(create).not.toHaveBeenCalled();
});

test('rejects a fractional seat increment and uses the seat count returned by the API', async () => {
  const user = userEvent.setup();
  let current = concert;
  const addSeats = vi.fn(() => {
    current = { ...concert, seatsAvailable: 20 };
    return json({ event: current });
  });
  renderDashboard({ handlers: {
    'GET /api/events': () => json({ events: [current] }),
    'POST /api/events/1/add-seats': addSeats,
  } });
  await screen.findByRole('heading', { name: concert.name });
  await user.click(rowFor(concert.name).getByRole('button', { name: 'Add Seats' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Add seats' }));
  const input = dialog.getByLabelText('Seats to add');

  fireEvent.change(input, { target: { value: '2.5' } });
  await user.click(dialog.getByRole('button', { name: 'Add seats' }));
  expect(input).toHaveAccessibleDescription(/Enter a whole number from 1/);
  expect(addSeats).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: '5' } });
  await user.click(dialog.getByRole('button', { name: 'Add seats' }));

  expect(addSeats).toHaveBeenCalledWith(expect.objectContaining({
    method: 'POST', credentials: 'include', body: JSON.stringify({ seats: 5 }),
  }));
  expect(await screen.findByText('Seats added')).toBeVisible();
  expect(rowFor(concert.name).getByText('20')).toBeVisible();
});

test('waits for deletion confirmation and removes only the deleted row', async () => {
  const user = userEvent.setup();
  let events = [concert, conference];
  const remove = vi.fn(() => {
    events = [conference];
    return json({ message: 'Event deleted' });
  });
  renderDashboard({ handlers: {
    'GET /api/events': () => json({ events }),
    'DELETE /api/events/1': remove,
  } });
  await screen.findByRole('heading', { name: concert.name });
  await user.click(rowFor(concert.name).getByRole('button', { name: 'Delete' }));
  const confirmation = screen.getByRole('dialog', { name: 'Delete this event?' });
  expect(confirmation.parentElement).toBe(document.body);
  await user.click(confirmation.querySelector('.modal-backdrop'));
  expect(confirmation).not.toBeInTheDocument();
  expect(remove).not.toHaveBeenCalled();
  await user.click(rowFor(concert.name).getByRole('button', { name: 'Delete' }));
  const reopenedConfirmation = screen.getByRole('dialog', { name: 'Delete this event?' });
  await user.click(within(reopenedConfirmation).getByRole('button', { name: 'Keep event' }));
  expect(reopenedConfirmation).not.toBeInTheDocument();
  expect(remove).not.toHaveBeenCalled();
  await user.click(rowFor(concert.name).getByRole('button', { name: 'Delete' }));
  await user.click(within(screen.getByRole('dialog', { name: 'Delete this event?' })).getByRole('button', { name: 'Delete event' }));

  expect(remove).toHaveBeenCalledWith(expect.objectContaining({ method: 'DELETE', credentials: 'include' }));
  expect(await screen.findByText('Event deleted')).toBeVisible();
  expect(screen.queryByRole('heading', { name: concert.name })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: conference.name })).toBeVisible();
});

test('shows a duplicate event code conflict and keeps the form and inventory intact', async () => {
  const user = userEvent.setup();
  const create = vi.fn(() => json({ error: 'Event code is already in use' }, 409));
  renderDashboard({ handlers: { 'POST /api/events': create } });
  const dialog = await openCreate(user);
  fillEventForm(dialog);
  fireEvent.change(dialog.getByLabelText('Event code'), { target: { value: 'con-101' } });
  await user.click(dialog.getByRole('button', { name: 'Create event' }));

  expect(await dialog.findByRole('alert')).toHaveTextContent('Event code is already in use');
  expect(dialog.getByLabelText('Event name')).toHaveValue('  Evening Quartet  ');
  expect(screen.getByRole('heading', { name: concert.name })).toBeVisible();
  expect(screen.queryByText('Event created')).not.toBeInTheDocument();
});

test('converts a changed local timestamp and preserves the row on an edit error', async () => {
  const user = userEvent.setup();
  const update = vi.fn(() => json({ error: 'The event time could not be saved' }, 400));
  renderDashboard({ handlers: { 'PUT /api/events/1': update } });
  await screen.findByRole('heading', { name: concert.name });
  await user.click(rowFor(concert.name).getByRole('button', { name: 'Edit' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Edit event' }));
  fireEvent.change(dialog.getByLabelText('Event date and time'), { target: { value: '2099-12-25T10:15' } });
  await user.click(dialog.getByRole('button', { name: 'Save changes' }));

  expect(await dialog.findByRole('alert')).toHaveTextContent('The event time could not be saved');
  expect(JSON.parse(update.mock.calls[0][0].body).eventDate).toBe(new Date(2099, 11, 25, 10, 15).toISOString());
  expect(rowFor(concert.name).getByText(/Dec 21, 2099/)).toBeVisible();
});

test('shows a deletion conflict and keeps the event with confirmed bookings', async () => {
  const user = userEvent.setup();
  renderDashboard({ handlers: {
    'DELETE /api/events/1': () => json({ error: 'Cannot delete an event with active confirmed bookings' }, 409),
  } });
  await screen.findByRole('heading', { name: concert.name });
  await user.click(rowFor(concert.name).getByRole('button', { name: 'Delete' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Delete this event?' }));
  await user.click(dialog.getByRole('button', { name: 'Delete event' }));

  expect(await dialog.findByRole('alert')).toHaveTextContent('Cannot delete an event with active confirmed bookings');
  expect(screen.getByRole('heading', { name: concert.name })).toBeVisible();
  expect(screen.queryByText('Event deleted')).not.toBeInTheDocument();
});
