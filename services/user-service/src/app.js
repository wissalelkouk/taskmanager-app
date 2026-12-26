const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { setupMetrics } = require('./metrics');

function createApp(repo, { jwtSecret }) {
  const app = express();
  app.use(express.json());
  setupMetrics(app);

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'user-service' }));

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

  app.post('/api/users/register', async (req, res, next) => {
    try {
      const { email, password } = req.body || {};
      if (!email || !password || password.length < 6) {
        return res.status(400).json({ error: 'Email et mot de passe (6 caractères min.) requis' });
      }
      const mail = String(email).toLowerCase();
      if (await repo.findByEmail(mail)) return res.status(409).json({ error: 'Email déjà utilisé' });
      const passwordHash = await bcrypt.hash(password, 10);
      const user = await repo.create({ email: mail, passwordHash });
      res.status(201).json({ id: user.id, email: user.email });
    } catch (e) { next(e); }
  });

  app.post('/api/users/login', async (req, res, next) => {
    try {
      const { email, password } = req.body || {};
      const user = email && (await repo.findByEmail(String(email).toLowerCase()));
      if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
        return res.status(401).json({ error: 'Identifiants invalides' });
      }
      const token = jwt.sign({ sub: String(user.id), email: user.email }, jwtSecret, { expiresIn: '2h' });
      res.json({ token });
    } catch (e) { next(e); }
  });

  app.get('/api/users/me', auth, async (req, res, next) => {
    try {
      const user = await repo.findById(req.user.sub);
      if (!user) return res.status(404).json({ error: 'Utilisateur introuvable' });
      res.json({ id: user.id, email: user.email });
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
