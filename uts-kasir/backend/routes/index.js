const express = require('express');
const { Kategori, Produk } = require('../models');
const { fail, integer, text, id } = require('../logic');
const { handle, send, find } = require('./common');
const router = express.Router();
router.use('/supplier', require('./supplier'));
router.use(require('./transactions'));
router.get('/kategori', handle(async (_, res) => send(res, await Kategori.find().sort({ nama_kategori: 1 }))));
router.get('/kategori/:id', handle(async (req, res) => send(res, await find(Kategori, req.params.id))));
router.post('/kategori', handle(async (req, res) => send(res, await Kategori.create({ nama_kategori: text(req.body.nama_kategori, 'Nama kategori') }), 201)));
router.put('/kategori/:id', handle(async (req, res) => {
  const doc = await find(Kategori, req.params.id); doc.nama_kategori = text(req.body.nama_kategori, 'Nama kategori'); await doc.save(); send(res, doc);
}));
router.delete('/kategori/:id', handle(async (req, res) => {
  const doc = await find(Kategori, req.params.id);
  if (await Produk.exists({ id_kategori: doc._id })) fail('Kategori masih digunakan produk.', 409);
  await doc.deleteOne(); send(res, null);
}));
async function productBody(body) {
  const data = { nama_produk: text(body.nama_produk, 'Nama produk'), id_kategori: id(body.id_kategori), harga_beli: integer(body.harga_beli, 'Harga beli'), harga_jual: integer(body.harga_jual, 'Harga jual'), stok: integer(body.stok, 'Stok') };
  if (!await Kategori.exists({ _id: data.id_kategori })) fail('Kategori tidak ditemukan.');
  return data;
}
router.get('/produk', handle(async (_, res) => send(res, await Produk.find().populate('id_kategori').sort({ nama_produk: 1 }))));
router.get('/produk/:id', handle(async (req, res) => send(res, await (await find(Produk, req.params.id)).populate('id_kategori'))));
router.post('/produk', handle(async (req, res) => send(res, await Produk.create(await productBody(req.body)), 201)));
router.put('/produk/:id', handle(async (req, res) => {
  const key = id(req.params.id); const data = await productBody(req.body);
  const doc = await Produk.findByIdAndUpdate(key, data, { new: true, runValidators: true });
  if (!doc) fail('Produk tidak ditemukan.', 404); send(res, doc);
}));
router.delete('/produk/:id', handle(async (req, res) => {
  const doc = await Produk.findByIdAndDelete(id(req.params.id)); if (!doc) fail('Produk tidak ditemukan.', 404); send(res, null);
}));
module.exports = router;
