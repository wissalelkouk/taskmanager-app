const express = require('express');
const path = require('path');
const { setupMetrics } = require('./metrics');

// Sert la page statique ; les appels /api/* sont routés par l'Ingress vers les autres services
function createApp() {
  const app = express();
  setupMetrics(app);
  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'frontend' }));
  app.use(express.static(path.join(__dirname, '..', 'public')));
  return app;
}
module.exports = { createApp };
