const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db/pool');

const credentials = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'TicketBooking123!',
};

const loginCredentials = { email: credentials.email, password: credentials.password };
const publicUser = { name: credentials.name, email: credentials.email, role: 'USER' };

async function insertUser() {
  const passwordHash = await bcrypt.hash(credentials.password, 4);
  const { rows: [user] } = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
    [credentials.name, credentials.email, passwordHash],
  );
  return user;
}

function tokenCookie(response) {
  return (response.headers['set-cookie'] ?? []).find((cookie) => cookie.startsWith('token='));
}

describe('POST /api/auth/register', () => {
  test.each([
    ['defaults to USER', credentials],
    ['ignores a client-supplied ADMIN role', { ...credentials, role: 'ADMIN' }],
  ])('%s and stores a password hash without returning it', async (_, payload) => {
    const response = await request(app).post('/api/auth/register').send(payload).expect(201);

    const { rows } = await pool.query(
      'SELECT id, name, email, role, password_hash FROM users WHERE email = $1',
      [credentials.email],
    );
    expect(rows).toHaveLength(1);
    const [user] = rows;
    expect(user).toMatchObject(publicUser);
    expect(user.password_hash).not.toBe(credentials.password);
    await expect(bcrypt.compare(credentials.password, user.password_hash)).resolves.toBe(true);

    const registeredUser = response.body.user ?? response.body;
    expect(registeredUser).toMatchObject({ id: user.id, ...publicUser });
    expect(registeredUser).not.toHaveProperty('password_hash');
    expect(response.body).not.toHaveProperty('password_hash');
  });

  test('rejects an email already in use with 409', async () => {
    await insertUser();
    await request(app).post('/api/auth/register').send(credentials).expect(409);
  });

  test.each([
    ['missing name', { email: credentials.email, password: credentials.password }],
    ['missing email', { name: credentials.name, password: credentials.password }],
    ['missing password', { name: credentials.name, email: credentials.email }],
    ['invalid name', { ...credentials, name: 123 }],
    ['invalid email', { ...credentials, email: 'not-an-email' }],
    ['invalid password', { ...credentials, password: 123 }],
  ])('rejects %s with 400', async (_, payload) => {
    const response = await request(app).post('/api/auth/register').send(payload).expect(400);
    expect(response.body).toMatchObject({ error: expect.any(String) });
  });
});

describe('POST /api/auth/login', () => {
  test('returns a signed token and user and sets an HttpOnly token cookie', async () => {
    const { id } = await insertUser();
    const response = await request(app).post('/api/auth/login').send(loginCredentials).expect(200);

    expect(response.body).toMatchObject({
      token: expect.any(String),
      user: { id, ...publicUser },
    });
    expect(response.body.user).not.toHaveProperty('password_hash');
    jwt.verify(response.body.token, process.env.JWT_SECRET);

    const cookie = tokenCookie(response);
    expect(cookie).toBeDefined();
    expect(cookie.split(';')[0]).toBe(`token=${response.body.token}`);
    expect(cookie).toMatch(/;\s*HttpOnly(?:;|$)/i);
    expect(cookie).toMatch(/;\s*SameSite=Lax(?:;|$)/i);
  });

  test.each([
    ['wrong password', { ...loginCredentials, password: 'IncorrectPassword123!' }],
    ['unknown email', { ...loginCredentials, email: 'unknown@example.com' }],
  ])('rejects %s with 401', async (_, payload) => {
    await insertUser();
    await request(app).post('/api/auth/login').send(payload).expect(401);
  });
});

describe('GET /api/auth/me', () => {
  test('returns the user when the client sends the login cookie', async () => {
    const { id } = await insertUser();
    const client = request.agent(app);
    await client.post('/api/auth/login').send(loginCredentials).expect(200);

    const response = await client.get('/api/auth/me').expect(200);
    expect(response.body.user ?? response.body).toMatchObject({ id, ...publicUser });
  });

  test('returns the user with a Bearer token and no cookie', async () => {
    const { id } = await insertUser();
    const login = await request(app).post('/api/auth/login').send(loginCredentials).expect(200);

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`)
      .expect(200);
    expect(response.body.user ?? response.body).toMatchObject({ id, ...publicUser });
  });

  test('returns 401 without credentials', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });
});

describe('POST /api/auth/logout', () => {
  test('returns 200 and clears the login cookie', async () => {
    await insertUser();
    const client = request.agent(app);
    await client.post('/api/auth/login').send(loginCredentials).expect(200);

    const response = await client.post('/api/auth/logout').expect(200);
    expect(tokenCookie(response)).toMatch(/^token=(?:;|$)/);
    await client.get('/api/auth/me').expect(401);
  });
});
