const router = require('express').Router();
function transactionNumber(date = new Date(), idValue = '') {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Jakarta', year:'numeric', month:'2-digit', day:'2-digit' }).format(date).replaceAll('-','');
  return `TRX-${day}-${String(idValue).slice(-6).toUpperCase()}`;
}
const { Produk, Pembelian, Penjualan, Supplier } = require('../models');
const { fail, integer, id, cart, checkout } = require('../logic');
const { normalizePurchase, purchaseItems } = require('../purchase');
const { handle, send, transaction } = require('./common');

router.post('/penjualan', handle(async (req, res) => {
  const requested = cart(req.body.items);
  const bayar = integer(req.body.uang_bayar, 'Uang bayar');
  const sale = await transaction(async session => {
    const items = [];
    for (const item of requested) {
      const p = await Produk.findById(item.id_produk).session(session);
      if (!p) fail('Produk tidak ditemukan.', 404);
      if (p.stok < item.jumlah) fail(`Stok ${p.nama_produk} tidak mencukupi.`, 409);
      items.push({ ...item, nama_produk: p.nama_produk, harga_jual: p.harga_jual, harga_beli: p.harga_beli, subtotal: integer(p.harga_jual * item.jumlah, 'Subtotal') });
    }
    const totals = checkout(items, bayar);
    for (const item of items) {
      const result = await Produk.updateOne({ _id: item.id_produk, stok: { $gte: item.jumlah } }, { $inc: { stok: -item.jumlah } }, { session });
      if (!result.modifiedCount) fail('Stok berubah. Silakan ulangi transaksi.', 409);
    }
    const [created] = await Penjualan.create([{ items, ...totals }], { session });
    created.nomor_transaksi = transactionNumber(created.createdAt || new Date(), created._id);
    if (typeof created.save === 'function') await created.save({ session });
    return created;
  });
  send(res, sale, 201);
}));
router.post('/pembelian', handle(async (req, res) => {
  const id_supplier = id(req.body.id_supplier);
  const requested = purchaseItems(req.body.items);
  const total_biaya = integer(requested.reduce((sum, item) => sum + item.subtotal, 0), 'Total biaya');
  const purchase = await transaction(async session => {
    // Kunci supplier sebelum restock agar transaksi tidak berlomba dengan penonaktifan/penghapusan.
    const supplier = await Supplier.findOneAndUpdate({ _id: id_supplier, aktif: true }, { $inc: { __v: 1 } }, { session, timestamps: false });
    if (!supplier) fail('Supplier tidak ditemukan atau tidak aktif.', 409);
    const items = [];
    for (const item of requested) {
      const p = await Produk.findById(item.id_produk).session(session);
      if (!p) fail('Produk tidak ditemukan.', 404);
      p.stok = integer(p.stok + item.jumlah, 'Stok');
      p.harga_beli = item.harga_beli_satuan;
      await p.save({ session });
      items.push({ ...item, nama_produk: p.nama_produk });
    }
    const [created] = await Pembelian.create([{ id_supplier, nama_supp: supplier.nama_supplier, items, total_biaya }], { session });
    return created;
  });
  send(res, purchase, 201);
}));
for (const [path, Model, normalize] of [['pembelian', Pembelian, normalizePurchase], ['penjualan', Penjualan, row => row]]) {
  router.get(`/${path}`, handle(async (_, res) => send(res, (await Model.find().sort({ createdAt: -1, _id: -1 }).lean()).map(normalize))));
  router.get(`/${path}/:id`, handle(async (req, res) => {
    const doc = await Model.findById(id(req.params.id)).lean();
    if (!doc) fail('Histori tidak ditemukan.', 404);
    send(res, normalize(doc));
  }));
  // Seperti aplikasi asal, hapus histori bukan pembatalan stok.
  router.delete(`/${path}/:id`, handle(async (req, res) => {
    const doc = await Model.findByIdAndDelete(id(req.params.id));
    if (!doc) fail('Histori tidak ditemukan.', 404);
    send(res, null);
  }));
}
module.exports = router;
