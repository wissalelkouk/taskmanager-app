const { createApp } = require('./app');
const { createPgRepo } = require('./repo.pg');

const port = process.env.PORT || 3000;
const jwtSecret = process.env.JWT_SECRET;
const dbUrl = process.env.DATABASE_URL;
if (!jwtSecret || !dbUrl) {
  console.error('JWT_SECRET et DATABASE_URL sont obligatoires');
  process.exit(1);
}
(async () => {
  const repo = await createPgRepo(dbUrl);
  createApp(repo, { jwtSecret }).listen(port, () => console.log(`user-service sur :${port}`));
})();
