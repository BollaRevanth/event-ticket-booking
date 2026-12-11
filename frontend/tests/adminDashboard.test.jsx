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
};
const conference = { ...concert, id: 2, eventCode: 'DEV-201', name: 'Developer Summit', category: 'conference' };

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

test('validates creation, previews the normalized code, and inserts the returned event immediately', async () => {
  const user = userEvent.setup();
  let finishRefresh;
  const refresh = new Promise((resolve) => { finishRefresh = resolve; });
  const getEvents = vi.fn().mockResolvedValueOnce(json({ events: [concert] })).mockReturnValue(refresh);
  const saved = {
    id: 3, eventCode: 'CON-102', name: 'Evening Quartet', venue: 'Main Hall',
    category: 'concert', eventDate: new Date(2099, 11, 18, 16, 45).toISOString(), ticketPrice: '25.50', seatsAvailable: 15,
  };
  const create = vi.fn(() => json({ event: saved }, 201));
  renderDashboard({ handlers: { 'GET /api/events': getEvents, 'POST /api/events': create } });
  const dialog = await openCreate(user);

  await user.click(dialog.getByRole('button', { name: 'Create event' }));
  expect(dialog.getByLabelText('Event code')).toHaveAccessibleDescription('Event code is required.');
  expect(dialog.getByLabelText('Event date and time')).toHaveAccessibleDescription('Enter a valid event date and time.');
  expect(create).not.toHaveBeenCalled();
  fillEventForm(dialog);
  expect(dialog.getByText('Saved as CON-102')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Create event' }));

  expect(create).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', credentials: 'include' }));
  expect(JSON.parse(create.mock.calls[0][0].body)).toEqual({
    eventCode: 'CON-102', name: 'Evening Quartet', venue: 'Main Hall', category: 'concert',
    eventDate: saved.eventDate, ticketPrice: 25.5, seatsAvailable: 15,
  });
  await screen.findByRole('heading', { name: saved.name });
  const row = rowFor(saved.name);
  expect(row.getByText(saved.eventCode)).toBeVisible();
  expect(row.getByText('$25.50')).toBeVisible();
  expect(row.getByText('15')).toBeVisible();
  expect(screen.getByText('Event created')).toBeVisible();
  await waitFor(() => expect(getEvents).toHaveBeenCalledTimes(2));
  finishRefresh(json({ events: [saved, concert] }));
});

test('prefills local date and other event fields, preserving unchanged timestamp precision on save', async () => {
  const user = userEvent.setup();
  let current = concert;
  const update = vi.fn(() => {
    current = { ...concert, name: 'Jazz Night Encore', ticketPrice: '22.50' };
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
  fireEvent.change(dialog.getByLabelText('Event name'), { target: { value: 'Jazz Night Encore' } });
  fireEvent.change(dialog.getByLabelText('Ticket price'), { target: { value: '22.50' } });
  await user.click(dialog.getByRole('button', { name: 'Save changes' }));

  expect(update).toHaveBeenCalledWith(expect.objectContaining({ method: 'PUT', credentials: 'include' }));
  expect(JSON.parse(update.mock.calls[0][0].body)).toMatchObject({ eventDate: concert.eventDate, ticketPrice: 22.5 });
  expect(await screen.findByRole('heading', { name: current.name })).toBeVisible();
  expect(rowFor(current.name).getByText('$22.50')).toBeVisible();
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
  const dialog = within(screen.getByRole('dialog', { name: 'Delete this event?' }));
  expect(remove).not.toHaveBeenCalled();
  await user.click(dialog.getByRole('button', { name: 'Delete event' }));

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
