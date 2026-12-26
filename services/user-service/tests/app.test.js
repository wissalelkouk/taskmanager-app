const request = require('supertest');
const { createApp } = require('../src/app');
const { createMemoryRepo } = require('../src/repo.memory');

const build = () => createApp(createMemoryRepo(), { jwtSecret: 'test-secret' });
const creds = { email: 'Ali@Example.com', password: 'secret123' };

describe('user-service', () => {
  test('GET /health répond ok', async () => {
    const res = await request(build()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('GET /metrics expose le format Prometheus', async () => {
    const app = build();
    await request(app).get('/health');
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.text).toContain('http_requests_total');
  });

  test('inscription valide puis doublon refusé (409)', async () => {
    const app = build();
    const r1 = await request(app).post('/api/users/register').send(creds);
    expect(r1.status).toBe(201);
    expect(r1.body.email).toBe('ali@example.com');
    expect(r1.body.passwordHash).toBeUndefined();
    const r2 = await request(app).post('/api/users/register').send(creds);
    expect(r2.status).toBe(409);
  });

  test('inscription invalide (mot de passe trop court) -> 400', async () => {
    const res = await request(build()).post('/api/users/register').send({ email: 'a@b.c', password: '123' });
    expect(res.status).toBe(400);
  });

  test('login correct renvoie un JWT utilisable sur /me', async () => {
    const app = build();
    await request(app).post('/api/users/register').send(creds);
    const login = await request(app).post('/api/users/login').send(creds);
    expect(login.status).toBe(200);
    const me = await request(app).get('/api/users/me').set('Authorization', `Bearer ${login.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe('ali@example.com');
  });

  test('login avec mauvais mot de passe -> 401', async () => {
    const app = build();
    await request(app).post('/api/users/register').send(creds);
    const res = await request(app).post('/api/users/login').send({ ...creds, password: 'faux-mdp' });
    expect(res.status).toBe(401);
  });

  test('/me sans token -> 401', async () => {
    const res = await request(build()).get('/api/users/me');
    expect(res.status).toBe(401);
  });
});
