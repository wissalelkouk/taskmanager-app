const request = require('supertest');
const { createApp } = require('../src/app');

describe('frontend', () => {
  test('GET /health répond ok', async () => {
    const res = await request(createApp()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('frontend');
  });

  test('GET / sert la page TaskManager', async () => {
    const res = await request(createApp()).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('TaskManager');
  });

  test('GET /metrics expose le format Prometheus', async () => {
    const app = createApp();
    await request(app).get('/health');
    const res = await request(app).get('/metrics');
    expect(res.text).toContain('http_requests_total');
  });
});
