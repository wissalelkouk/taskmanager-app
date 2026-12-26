const client = require('prom-client');

// Expose /metrics (format Prometheus) + compteur et histogramme HTTP
function setupMetrics(app) {
  const register = new client.Registry();
  client.collectDefaultMetrics({ register });
  const labelNames = ['method', 'route', 'status'];
  const counter = new client.Counter({
    name: 'http_requests_total', help: 'Total des requêtes HTTP', labelNames, registers: [register],
  });
  const hist = new client.Histogram({
    name: 'http_request_duration_seconds', help: 'Durée des requêtes HTTP', labelNames,
    buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2], registers: [register],
  });
  app.use((req, res, next) => {
    const end = hist.startTimer();
    res.on('finish', () => {
      const route = req.route ? (req.baseUrl || '') + req.route.path : 'unmatched';
      const labels = { method: req.method, route, status: res.statusCode };
      counter.inc(labels);
      end(labels);
    });
    next();
  });
  app.get('/metrics', async (_req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });
}
module.exports = { setupMetrics };
