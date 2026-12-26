const express = require('express');
const { setupMetrics } = require('./metrics');

const MAX = 100; // on garde les 100 dernières notifications en mémoire

function createApp() {
  const app = express();
  app.use(express.json());
  setupMetrics(app);
  const notifications = [];

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'notification-service' }));

  app.post('/notify', (req, res) => {
    const { userId, message, type } = req.body || {};
    if (!userId || !message) return res.status(400).json({ error: 'userId et message requis' });
    const n = { id: notifications.length + 1, userId: String(userId), type: type || 'INFO', message, createdAt: new Date().toISOString() };
    notifications.push(n);
    if (notifications.length > MAX) notifications.shift();
    console.log(`[NOTIFICATION] ${n.type} -> user ${n.userId}: ${n.message}`);
    res.status(201).json(n);
  });

  app.get('/api/notifications', (req, res) => {
    const { userId } = req.query;
    res.json(userId ? notifications.filter((n) => n.userId === String(userId)) : notifications);
  });
  app.get("/api/notifications/version", (_req, res) => res.json({ service: "notification-service", version: "v2" }));

  return app;
}
module.exports = { createApp };
