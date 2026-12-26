const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['todo', 'doing', 'done'], default: 'todo' },
  },
  { timestamps: true }
);
const Task = mongoose.models.Task || mongoose.model('Task', schema);

const out = (d) => d && {
  id: String(d._id), userId: d.userId, title: d.title, description: d.description,
  status: d.status, createdAt: d.createdAt, updatedAt: d.updatedAt,
};
const ok = (id) => mongoose.isValidObjectId(id);

async function createMongoRepo(url) {
  for (let i = 1; i <= 30; i++) {
    try { await mongoose.connect(url, { serverSelectionTimeoutMS: 3000 }); break; } catch (e) {
      if (i === 30) throw e;
      console.log(`MongoDB indisponible (essai ${i}/30)...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  return {
    async list(userId) { return (await Task.find({ userId }).sort({ createdAt: -1 })).map(out); },
    async create(data) { return out(await Task.create(data)); },
    async get(userId, id) { return ok(id) ? out(await Task.findOne({ _id: id, userId })) : null; },
    async update(userId, id, patch) {
      if (!ok(id)) return null;
      const set = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
      return out(await Task.findOneAndUpdate({ _id: id, userId }, set, { new: true, runValidators: true }));
    },
    async remove(userId, id) {
      if (!ok(id)) return false;
      return (await Task.deleteOne({ _id: id, userId })).deletedCount > 0;
    },
  };
}
module.exports = { createMongoRepo };
