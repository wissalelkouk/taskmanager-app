const { Pool } = require('pg');

const map = (r) => r && { id: r.id, email: r.email, passwordHash: r.password_hash };

async function createPgRepo(connectionString) {
  const pool = new Pool({ connectionString });
  // La base peut démarrer après le service (Kubernetes) : on réessaie
  for (let i = 1; i <= 30; i++) {
    try {
      await pool.query(`CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT now())`);
      break;
    } catch (e) {
      if (i === 30) throw e;
      console.log(`PostgreSQL indisponible (essai ${i}/30)...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  return {
    async findByEmail(email) {
      return map((await pool.query('SELECT * FROM users WHERE email=$1', [email])).rows[0]);
    },
    async findById(id) {
      if (!/^\d+$/.test(String(id))) return null;
      return map((await pool.query('SELECT * FROM users WHERE id=$1', [id])).rows[0]);
    },
    async create({ email, passwordHash }) {
      return map((await pool.query(
        'INSERT INTO users(email,password_hash) VALUES($1,$2) RETURNING *', [email, passwordHash])).rows[0]);
    },
  };
}
module.exports = { createPgRepo };
