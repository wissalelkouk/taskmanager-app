const request = require('supertest');
const { createApp } = require('../src/app');

test('GET /api/notifications/version renvoie la version', async () => {
  const res = await request(createApp()).get('/api/notifications/version');
  expect(res.status).toBe(200);
  expect(res.body.version).toBe('v2');
});
