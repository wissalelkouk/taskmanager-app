const { createApp } = require('./app');
const { createMongoRepo } = require('./repo.mongo');

const port = process.env.PORT || 3000;
const { JWT_SECRET, MONGO_URL, NOTIFICATION_URL } = process.env;
if (!JWT_SECRET || !MONGO_URL) {
  console.error('JWT_SECRET et MONGO_URL sont obligatoires');
  process.exit(1);
}

const notify = async (payload) => {
  if (!NOTIFICATION_URL) return;
  try {
    await fetch(`${NOTIFICATION_URL}/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2000),
    });
  } catch (e) {
    console.error('Notification non envoyée :', e.message);
  }
};

(async () => {
  const repo = await createMongoRepo(MONGO_URL);
  createApp(repo, { jwtSecret: JWT_SECRET, notify }).listen(port, () => console.log(`task-service sur :${port}`));
})();
