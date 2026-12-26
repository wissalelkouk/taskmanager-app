// Dépôt en mémoire : utilisé pour les tests (aucune base requise)
function createMemoryRepo() {
  const users = [];
  let seq = 1;
  return {
    async findByEmail(email) { return users.find((u) => u.email === email) || null; },
    async findById(id) { return users.find((u) => String(u.id) === String(id)) || null; },
    async create({ email, passwordHash }) {
      const u = { id: seq++, email, passwordHash };
      users.push(u);
      return u;
    },
  };
}
module.exports = { createMemoryRepo };
