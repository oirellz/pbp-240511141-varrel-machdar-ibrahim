const mongoose = require('mongoose');
const { fail, id } = require('../logic');
const handle = fn => (req, res, next) => Promise.resolve().then(() => fn(req, res)).catch(next);
const send = (res, data, status = 200) => res.status(status).json({ sukses: true, data });
async function find(Model, key) {
  const doc = await Model.findById(id(key));
  if (!doc) fail('Data tidak ditemukan.', 404);
  return doc;
}
async function transaction(fn) {
  const session = await mongoose.startSession();
  try { return await session.withTransaction(() => fn(session)); }
  finally { await session.endSession(); }
}
module.exports = { handle, send, find, transaction };
