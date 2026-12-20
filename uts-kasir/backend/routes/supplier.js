const router = require('express').Router();
const { Supplier, Pembelian } = require('../models');
const { fail, id, text } = require('../logic');
const { handle, send, find, transaction } = require('./common');

function supplierBody(body, current) {
  const data = {};
  for (const [key, label] of [['kode_supplier', 'Kode supplier'], ['nama_supplier', 'Nama supplier']]) {
    if (!current || key in body) data[key] = text(body[key], label);
  }
  for (const key of ['telepon', 'alamat', 'nama_kontak']) {
    if (key in body) {
      if (typeof body[key] !== 'string' || body[key].trim().length > 120) fail(`${key} tidak valid (maks. 120 karakter).`);
      data[key] = body[key].trim();
    }
  }
  if ('aktif' in body) {
    if (typeof body.aktif !== 'boolean') fail('Status aktif harus boolean.');
    data.aktif = body.aktif;
  }
  return data;
}
router.get('/', handle(async (req, res) => {
  const filter = {};
  if (req.query.aktif !== undefined) {
    if (!['true', 'false'].includes(req.query.aktif)) fail('Filter aktif tidak valid.');
    filter.aktif = req.query.aktif === 'true';
  }
  if (req.query.q) {
    const regex = new RegExp(text(req.query.q, 'Pencarian').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = ['kode_supplier', 'nama_supplier', 'telepon', 'alamat', 'nama_kontak'].map(key => ({ [key]: regex }));
  }
  send(res, await Supplier.find(filter).sort({ nama_supplier: 1 }));
}));
router.get('/:id', handle(async (req, res) => send(res, await find(Supplier, req.params.id))));
router.post('/', handle(async (req, res) => send(res, await Supplier.create(supplierBody(req.body)), 201)));
router.put('/:id', handle(async (req, res) => {
  const doc = await Supplier.findByIdAndUpdate(id(req.params.id), { $set: supplierBody(req.body, true) }, { new: true, runValidators: true });
  if (!doc) fail('Supplier tidak ditemukan.', 404);
  send(res, doc);
}));
router.delete('/:id', handle(async (req, res) => {
  const _id = id(req.params.id);
  const result = await transaction(async session => {
    const doc = await Supplier.findOneAndUpdate({ _id }, { $set: { aktif: false } }, { session, new: true });
    if (!doc) fail('Supplier tidak ditemukan.', 404);
    if (await Pembelian.exists({ id_supplier: _id }).session(session)) return doc;
    await doc.deleteOne({ session });
    return null;
  });
  send(res, result);
}));
module.exports = router;
