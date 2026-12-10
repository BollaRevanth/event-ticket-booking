const request = require('supertest');
const app = require('../src/app');

test('GET /api/health returns 200 with the API status', async () => {
  await request(app).get('/api/health').expect(200, { status: 'ok' });
});

test('an unknown route returns a JSON 404', async () => {
  await request(app).get('/api/missing').expect(404, { error: 'Route not found' });
});
