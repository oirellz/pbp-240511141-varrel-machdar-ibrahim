const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const express = require('express');
const mongoose = require('mongoose');
const models = require('../models');
const routes = require('../routes');
const { purchaseItems, normalizePurchase } = require('../purchase');
const { skipReplica, startReplica } = require('../test-support/replica');
const objectId = () => String(new mongoose.Types.ObjectId());

test('pembelian: subtotal dari input, harga nol sah; tolak duplikat, kuantitas invalid, overflow', () => {
  const id_produk = objectId();
  const row = { id_produk, jumlah: '3', harga_beli_satuan: 12, subtotal: 1 };
  assert.deepEqual(purchaseItems([row]), [{ ...row, jumlah: 3, subtotal: 36 }]);
  assert.equal(purchaseItems([{ ...row, harga_beli_satuan: 0 }])[0].subtotal, 0);
  for (const rows of [[], [row, row], [{ ...row, jumlah: 0 }], [{ ...row, harga_beli_satuan: Number.MAX_SAFE_INTEGER }]]) assert.throws(() => purchaseItems(rows));
});
test('histori lama: pertahankan kolom asli, bentuk detail tanpa mengubah dokumen', () => {
  const line = { id_produk: objectId(), nama_produk: 'Teh', jumlah: 2, harga_beli_satuan: 4 };
  const old = { ...line, total_biaya: 8, nama_supp: 'Lama' };
  const result = normalizePurchase(old);
  assert.deepEqual(result, { ...old, items: [{ ...line, subtotal: 8 }] });
  assert.equal(old.items, undefined);
  assert.deepEqual(normalizePurchase(result), result);
});

async function api(t) {
  const app = express();
  app.use(express.json(), routes);
  app.use((err, req, res, next) => res.status(err.status || (err.code === 11000 ? 409 : 500)).json({ pesan: err.message }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return async (method, url, body, expected = 200) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${url}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const json = await response.json();
    assert.equal(response.status, expected, JSON.stringify(json));
    return json.data;
  };
}
test('validasi route sebelum menyentuh database', async t => {
  const call = await api(t);
  await call('GET', '/supplier?aktif=semua', undefined, 400);
  await call('POST', '/supplier', { nama_supplier: 'Foo', kode_supplier: 'A', aktif: 'false' }, 400);
  await call('POST', '/pembelian', { id_supplier: objectId(), items: [] }, 400);
  await call('POST', '/penjualan', { items: [] }, 400);
  await call('GET', '/pembelian/x', undefined, 400);
});

test('HTTP dengan model terisolasi: restock, snapshot biaya, checkout, histori baca-saja', async t => {
  const session = { withTransaction: callback => callback(), endSession: async () => {} };
  t.mock.method(mongoose, 'startSession', async () => session);
  const [a, b, supplier] = [objectId(), objectId(), objectId()];
  const products = new Map([a, b].map((key, index) => [key, { nama_produk: `Produk ${index}`, stok: 0, harga_jual: 12, save: async options => assert.equal(options.session, session) }]));
  t.mock.method(models.Supplier, 'findOneAndUpdate', (query, update, options) => {
    assert.deepEqual(query, { _id: supplier, aktif: true });
    assert.equal(options.session, session);
    return { nama_supplier: 'Pemasok' };
  });
  t.mock.method(models.Produk, 'findById', key => ({ session(s) { assert.equal(s, session); return products.get(key); } }));
  t.mock.method(models.Produk, 'updateOne', (query, update, options) => {
    assert.equal(options.session, session);
    const product = products.get(query._id);
    if (product.stok < query.stok.$gte) return { modifiedCount: 0 };
    product.stok += update.$inc.stok;
    return { modifiedCount: 1 };
  });
  for (const Model of [models.Pembelian, models.Penjualan]) {
    const docs = new Map();
    t.mock.method(Model, 'create', ([row], options) => {
      assert.equal(options.session, session);
      const doc = { ...row, _id: objectId() };
      docs.set(doc._id, doc);
      return [doc];
    });
    t.mock.method(Model, 'findById', key => ({ lean: () => docs.get(key) }));
  }
  const call = await api(t);
  const items = [a, b].map((id_produk, i) => ({ id_produk, jumlah: 3, harga_beli_satuan: i + 5 }));
  const purchase = await call('POST', '/pembelian', { id_supplier: supplier, nama_supp: 'Palsu', items }, 201);
  assert.equal(purchase.nama_supp, 'Pemasok');
  assert.equal(purchase.total_biaya, 33);
  assert.deepEqual([...products.values()].map(p => [p.stok, p.harga_beli]), [[3, 5], [3, 6]]);
  const checkout = { items: [{ id_produk: b, jumlah: 2, harga_beli: 0 }], uang_bayar: 30 };
  const sale = await call('POST', '/penjualan', checkout, 201);
  await call('POST', '/penjualan', checkout, 409);
  products.get(b).harga_beli = 90;
  const receipt = await call('GET', `/penjualan/${sale._id}`);
  assert.equal(receipt.items[0].harga_beli, 6);
  assert.equal(receipt.uang_kembali, 6);
  assert.equal(products.get(b).stok, 1);
  assert.deepEqual(await call('GET', `/pembelian/${purchase._id}`), purchase);
});

test('replica lokal terisolasi: CRUD supplier, transaksi, rollback, stok, histori', { skip: skipReplica }, async t => {
  const uri = await startReplica(t);
  await mongoose.connect(uri);
  try {
    await Promise.all(Object.values(models).map(Model => Model.init()));
    const call = await api(t);
    const input = { nama_supplier: 'Supplier Lama', kode_supplier: 'x1', telepon: '0810', alamat: 'Jl. 1', nama_kontak: 'Ani' };
    const supplier = await call('POST', '/supplier', input, 201);
    const url = `/supplier/${supplier._id}`;
    assert.equal((await call('GET', url)).telepon, '0810');
    await call('POST', '/supplier', { ...input, kode_supplier: 'X1' }, 409);
    assert.equal((await call('GET', '/supplier?q=LaMa&aktif=true')).length, 1);
    assert.equal((await call('GET', '/supplier?q=.*')).length, 0);
    const unused = await call('POST', '/supplier', { ...input, kode_supplier: 'x2' }, 201);
    await call('DELETE', `/supplier/${unused._id}`);
    await call('GET', `/supplier/${unused._id}`, undefined, 404);
    const products = await models.Produk.create(['Teh', 'Roti'].map(nama_produk => ({ nama_produk, id_kategori: objectId(), stok: 1, harga_jual: 20, harga_beli: 1 })));
    const [a, b] = products.map(p => String(p._id));
    const items = [a, b].map(id_produk => ({ id_produk, jumlah: 2, harga_beli_satuan: 8 }));
    const buy = { id_supplier: supplier._id, nama_supp: 'Palsu', items };
    const stock = async key => (await models.Produk.findById(key)).stok;
    await call('POST', '/pembelian', { ...buy, items: [items[0], { ...items[1], id_produk: objectId() }] }, 404);
    assert.equal(await stock(a), 1);
    assert.equal((await models.Produk.findById(a)).harga_beli, 1);
    assert.equal(await models.Pembelian.countDocuments(), 0);
    const purchase = await call('POST', '/pembelian', buy, 201);
    assert.equal(purchase.total_biaya, 32);
    assert.deepEqual(await Promise.all([stock(a), stock(b)]), [3, 3]);
    const sell = { items: [{ id_produk: a, jumlah: 2, harga_beli: 99 }], uang_bayar: 50 };
    await call('POST', '/penjualan', { ...sell, uang_bayar: 0 }, 400);
    const sale = await call('POST', '/penjualan', sell, 201);
    assert.equal(sale.uang_kembali, 10);
    await call('POST', '/penjualan', sell, 409);
    assert.equal(await stock(a), 1);
    await call('POST', '/pembelian', { ...buy, items: [{ ...items[0], harga_beli_satuan: 12 }] }, 201);
    assert.equal((await call('GET', `/penjualan/${sale._id}`)).items[0].harga_beli, 8);
    assert.equal(await stock(a), 3);
    assert.equal((await call('GET', '/penjualan')).length, 1);
    await call('PUT', url, { nama_supplier: 'Nama Baru' });
    assert.equal((await call('GET', `/pembelian/${purchase._id}`)).nama_supp, input.nama_supplier);
    await call('DELETE', url);
    assert.equal((await call('GET', url)).aktif, false);
    assert.deepEqual(await call('GET', '/supplier?aktif=true'), []);
    await call('POST', '/pembelian', buy, 409);
    const { insertedId } = await models.Pembelian.collection.insertOne({ id_produk: products[0]._id, nama_produk: 'Teh Lama', jumlah: 3, harga_beli_satuan: 3, nama_supp: 'Supplier Legasi', total_biaya: 9 });
    assert.equal((await call('GET', `/pembelian/${insertedId}`)).items[0].subtotal, 9);
    assert.equal((await call('GET', '/pembelian')).length, 3);
  } finally { await mongoose.disconnect(); }
});
