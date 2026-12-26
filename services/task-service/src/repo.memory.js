function createMemoryRepo() {
  const tasks = [];
  let seq = 1;
  const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  return {
    async list(userId) { return tasks.filter((t) => t.userId === userId); },
    async create(data) { const t = { id: String(seq++), ...data }; tasks.push(t); return t; },
    async get(userId, id) { return tasks.find((t) => t.id === id && t.userId === userId) || null; },
    async update(userId, id, patch) {
      const t = tasks.find((x) => x.id === id && x.userId === userId);
      if (!t) return null;
      Object.assign(t, clean(patch));
      return t;
    },
    async remove(userId, id) {
      const i = tasks.findIndex((t) => t.id === id && t.userId === userId);
      if (i < 0) return false;
      tasks.splice(i, 1);
      return true;
    },
  };
}
module.exports = { createMemoryRepo };
