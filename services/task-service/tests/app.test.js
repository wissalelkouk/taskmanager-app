const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp } = require('../src/app');
const { createMemoryRepo } = require('../src/repo.memory');

const SECRET = 'test-secret';
const tokenFor = (id) => jwt.sign({ sub: id, email: `${id}@x.com` }, SECRET);
const build = (notify = jest.fn().mockResolvedValue()) => ({
  notify,
  app: createApp(createMemoryRepo(), { jwtSecret: SECRET, notify }),
});
const auth = (id = '1') => ({ Authorization: `Bearer ${tokenFor(id)}` });

describe('task-service', () => {
  test('GET /health', async () => {
    const { app } = build();
    expect((await request(app).get('/health')).status).toBe(200);
  });

  test('sans token -> 401', async () => {
    const { app } = build();
    expect((await request(app).get('/api/tasks')).status).toBe(401);
  });

  test('token invalide -> 401', async () => {
    const { app } = build();
    const res = await request(app).get('/api/tasks').set('Authorization', 'Bearer abc');
    expect(res.status).toBe(401);
  });

  test('création -> 201 et notification envoyée', async () => {
    const { app, notify } = build();
    const res = await request(app).post('/api/tasks').set(auth()).send({ title: 'Écrire le rapport' });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('todo');
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ userId: '1', type: 'TASK_CREATED' }));
  });

  test('une panne du service de notification ne bloque pas la création', async () => {
    const { app } = build(jest.fn().mockRejectedValue(new Error('down')));
    const res = await request(app).post('/api/tasks').set(auth()).send({ title: 'Résilience' });
    expect(res.status).toBe(201);
  });

  test('title manquant -> 400 ; status invalide -> 400', async () => {
    const { app } = build();
    expect((await request(app).post('/api/tasks').set(auth()).send({})).status).toBe(400);
    expect((await request(app).post('/api/tasks').set(auth()).send({ title: 'x', status: 'nope' })).status).toBe(400);
  });

  test('chaque utilisateur ne voit que ses tâches', async () => {
    const { app } = build();
    await request(app).post('/api/tasks').set(auth('1')).send({ title: 'A' });
    await request(app).post('/api/tasks').set(auth('2')).send({ title: 'B' });
    const res = await request(app).get('/api/tasks').set(auth('1'));
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe('A');
  });

  test('mise à jour, passage à done notifie, puis suppression', async () => {
    const { app, notify } = build();
    const created = await request(app).post('/api/tasks').set(auth()).send({ title: 'T' });
    const id = created.body.id;
    const up = await request(app).put(`/api/tasks/${id}`).set(auth()).send({ status: 'done' });
    expect(up.status).toBe(200);
    expect(up.body.status).toBe('done');
    expect(notify).toHaveBeenCalledWith(expect.objectContaining({ type: 'TASK_DONE' }));
    expect((await request(app).delete(`/api/tasks/${id}`).set(auth())).status).toBe(204);
    expect((await request(app).get(`/api/tasks/${id}`).set(auth())).status).toBe(404);
  });

  test("un utilisateur ne peut pas modifier la tâche d'un autre", async () => {
    const { app } = build();
    const created = await request(app).post('/api/tasks').set(auth('1')).send({ title: 'Privée' });
    const res = await request(app).put(`/api/tasks/${created.body.id}`).set(auth('2')).send({ title: 'hack' });
    expect(res.status).toBe(404);
  });
});
