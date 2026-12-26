const express = require('express');
const jwt = require('jsonwebtoken');
const { setupMetrics } = require('./metrics');

const STATUSES = ['todo', 'doing', 'done'];

// repo : accès aux données ; notify : fonction async appelant notification-service
function createApp(repo, { jwtSecret, notify = async () => {} }) {
  const app = express();
  app.use(express.json());
  setupMetrics(app);

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'task-service' }));

  const auth = (req, res, next) => {
    const h = req.headers.authorization || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Token manquant' });
    try {
      req.user = jwt.verify(token, jwtSecret);
      next();
    } catch {
      res.status(401).json({ error: 'Token invalide ou expiré' });
    }
  };
  app.use('/api/tasks', auth);

  app.get('/api/tasks', async (req, res, next) => {
    try { res.json(await repo.list(req.user.sub)); } catch (e) { next(e); }
  });

  app.post('/api/tasks', async (req, res, next) => {
    try {
      const { title, description = '', status = 'todo' } = req.body || {};
      if (!title) return res.status(400).json({ error: 'title requis' });
      if (!STATUSES.includes(status)) return res.status(400).json({ error: `status doit être ${STATUSES.join('|')}` });
      const task = await repo.create({ userId: req.user.sub, title, description, status });
      // Appel asynchrone : une panne de notification ne bloque jamais la création
      Promise.resolve(notify({ userId: req.user.sub, type: 'TASK_CREATED', message: `Tâche créée : ${title}` })).catch(() => {});
      res.status(201).json(task);
    } catch (e) { next(e); }
  });

  app.get('/api/tasks/:id', async (req, res, next) => {
    try {
      const t = await repo.get(req.user.sub, req.params.id);
      t ? res.json(t) : res.status(404).json({ error: 'Tâche introuvable' });
    } catch (e) { next(e); }
  });

  app.put('/api/tasks/:id', async (req, res, next) => {
    try {
      const { title, description, status } = req.body || {};
      if (status && !STATUSES.includes(status)) return res.status(400).json({ error: `status doit être ${STATUSES.join('|')}` });
      const t = await repo.update(req.user.sub, req.params.id, { title, description, status });
      if (!t) return res.status(404).json({ error: 'Tâche introuvable' });
      if (status === 'done') {
        Promise.resolve(notify({ userId: req.user.sub, type: 'TASK_DONE', message: `Tâche terminée : ${t.title}` })).catch(() => {});
      }
      res.json(t);
    } catch (e) { next(e); }
  });

  app.delete('/api/tasks/:id', async (req, res, next) => {
    try {
      (await repo.remove(req.user.sub, req.params.id)) ? res.status(204).end() : res.status(404).json({ error: 'Tâche introuvable' });
    } catch (e) { next(e); }
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Erreur interne' });
  });
  return app;
}
module.exports = { createApp };
