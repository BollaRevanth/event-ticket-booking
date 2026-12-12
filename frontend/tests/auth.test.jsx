import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import App from '../src/App.jsx';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

function renderApp(path, handlers = {}) {
  const fetchMock = vi.fn(async (url, options) => {
    if (handlers[url]) return handlers[url](options);
    if (url === '/api/auth/me') return json({ error: 'Authentication required' }, 401);
    throw new Error('Unexpected request to ' + url);
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
  return fetchMock;
}

test.each(['/events', '/bookings', '/admin'])('redirects a guest from %s to login after checking the session', async (path) => {
  const fetchMock = renderApp(path);

  expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeVisible();
  expect(fetchMock).toHaveBeenCalledWith('/api/auth/me', expect.objectContaining({ credentials: 'include' }));
  expect(screen.queryByRole('navigation', { name: 'Main navigation' })).not.toBeInTheDocument();
});

test('submits login credentials, disables submit while waiting, and shows the API error', async () => {
  const user = userEvent.setup();
  let finishLogin;
  const response = new Promise((resolve) => { finishLogin = resolve; });
  const login = vi.fn(() => response);
  renderApp('/login', { '/api/auth/login': login });

  await user.type(screen.getByLabelText('Email address'), 'ada@example.com');
  await user.type(screen.getByLabelText('Password'), 'WrongPassword!');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));

  expect(login).toHaveBeenCalledWith(expect.objectContaining({
    method: 'POST',
    credentials: 'include',
    body: JSON.stringify({ email: 'ada@example.com', password: 'WrongPassword!' }),
  }));
  expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
  finishLogin(json({ error: 'Invalid email or password' }, 401));

  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
});

test('validates registration inline and submits valid details', async () => {
  const user = userEvent.setup();
  const register = vi.fn(() => json({ user: { id: 1, name: 'Ada', role: 'USER' } }, 201));
  renderApp('/register', { '/api/auth/register': register });

  const name = screen.getByLabelText('Full name');
  const email = screen.getByLabelText('Email address');
  const password = screen.getByLabelText('Password');
  const submit = screen.getByRole('button', { name: 'Create account' });
  await user.type(email, 'invalid');
  await user.type(password, 'short');
  await user.click(submit);

  expect(name).toHaveAccessibleDescription('Enter your full name.');
  expect(email).toHaveAccessibleDescription('Enter a valid email address.');
  expect(password).toHaveAccessibleDescription('Use at least 8 characters.');
  expect(register).not.toHaveBeenCalled();

  await user.type(name, '  Ada Lovelace  ');
  await user.clear(email);
  await user.type(email, 'ada@example.com');
  await user.clear(password);
  await user.type(password, 'TicketBooking123!');
  await user.click(submit);

  expect(register).toHaveBeenCalledWith(expect.objectContaining({
    method: 'POST',
    credentials: 'include',
    body: JSON.stringify({ name: 'Ada Lovelace', email: 'ada@example.com', password: 'TicketBooking123!' }),
  }));
  expect(await screen.findByText('Account created. Sign in to continue.')).toBeVisible();
  expect(screen.getByLabelText('Email address')).toHaveValue('ada@example.com');
});

test('hydrates a regular user and keeps them out of the admin dashboard', async () => {
  renderApp('/admin', {
    '/api/auth/me': () => json({ user: { name: 'Demo User', role: 'USER' } }),
  });

  expect(await screen.findByRole('heading', { name: 'Events' })).toBeVisible();
  expect(screen.getByText('Demo User')).toBeVisible();
  expect(screen.getByRole('link', { name: 'My Bookings' })).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Admin Dashboard' })).not.toBeInTheDocument();
});

test('fills the seeded credentials, returns an admin to the requested page, and signs out', async () => {
  const user = userEvent.setup();
  const login = vi.fn(() => json({ user: { name: 'Demo Admin', role: 'ADMIN' }, token: 'unused-token' }));
  const logout = vi.fn(() => json({ message: 'Logged out' }));
  renderApp('/admin', { '/api/auth/login': login, '/api/auth/logout': logout });

  await user.click(await screen.findByRole('button', { name: 'Fill Demo User' }));
  expect(screen.getByLabelText('Email address')).toHaveValue('user@example.com');
  expect(screen.getByLabelText('Password')).toHaveValue('DemoUser123!');
  await user.click(screen.getByRole('button', { name: 'Fill Demo Admin' }));
  expect(screen.getByLabelText('Email address')).toHaveValue('admin@example.com');
  expect(screen.getByLabelText('Password')).toHaveValue('DemoAdmin123!');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));

  expect(await screen.findByRole('heading', { name: 'Admin Dashboard' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Admin Dashboard' })).toBeVisible();
  expect(screen.getByText('Demo Admin')).toBeVisible();
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(0);
  await user.click(screen.getByRole('button', { name: 'Logout' }));
  const confirmation = await screen.findByRole('dialog', { name: 'Log out of your account?' });
  expect(logout).not.toHaveBeenCalled();
  await user.click(within(confirmation).getByRole('button', { name: 'Cancel' }));
  expect(logout).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Logout' }));
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Log out' }));
  expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeVisible();
  expect(logout).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', credentials: 'include' }));
});
