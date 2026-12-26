const request = require('supertest');
const { createApp } = require('../src/app');

describe('notification-service', () => {
  test('GET /health', async () => {
    const res = await request(createApp()).get('/health');
    expect(res.status).toBe(200);
  });

  test('POST /notify enregistre une notification', async () => {
    const app = createApp();
    const res = await request(app).post('/notify').send({ userId: '1', message: 'Bonjour', type: 'TASK_CREATED' });
    expect(res.status).toBe(201);
    const list = await request(app).get('/api/notifications?userId=1');
    expect(list.body).toHaveLength(1);
    expect(list.body[0].message).toBe('Bonjour');
  });

  test('POST /notify sans message -> 400', async () => {
    const res = await request(createApp()).post('/notify').send({ userId: '1' });
    expect(res.status).toBe(400);
  });

  test('le filtre par userId isole les utilisateurs', async () => {
    const app = createApp();
    await request(app).post('/notify').send({ userId: '1', message: 'a' });
    await request(app).post('/notify').send({ userId: '2', message: 'b' });
    const res = await request(app).get('/api/notifications?userId=2');
    expect(res.body).toHaveLength(1);
  });
});
