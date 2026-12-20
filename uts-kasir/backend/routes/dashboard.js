const express = require('express');
const { Produk, Kategori, Supplier, Penjualan, Pembelian } = require('../models');
const router = express.Router();
const DAY = 86400000;
const timezone = 'Asia/Jakarta';
const dateKey = date => new Intl.DateTimeFormat('sv-SE', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

function periods(now) {
  const today = dateKey(now);
  const midnight = Date.parse(`${today}T00:00:00+07:00`);
  const days = Array.from({length: 7}, (_, i) => dateKey(midnight - (6-i)*DAY));
  const [year, month] = today.split('-').map(Number);
  const months = Array.from({length: 6}, (_, i) => new Date(Date.UTC(year, month - 6 + i, 1)).toISOString().slice(0,7));
  return { today, days, months, from: new Date(`${months[0]}-01T00:00:00+07:00`), until: new Date(midnight + DAY) };
}
function series(keys, sales, purchases) {
  const rows = new Map(keys.map(label => [label, {label, penjualan: 0, pembelian: 0}]));
  for (const [docs, key] of [[sales,'penjualan'],[purchases,'pembelian']]) {
    for (const doc of docs) { const row = rows.get(doc._id.slice(0, keys[0].length)); if (row) row[key] += doc.total; }
  }
  return [...rows.values()];
}
function daily(Model, field, period, sale = false) {
  const group = { _id: {$dateToString: {format:'%Y-%m-%d', date:'$createdAt', timezone}}, total: {$sum: `$${field}`} };
  if (sale) {
    group.incomplete = {$max: {$cond: [{$anyElementTrue: [{$map: {input:'$items', as:'i', in: {$not: [{$isNumber:'$$i.harga_beli'}]}}}]}, 1, 0]}};
    group.cost = {$sum: {$sum: {$map: {input:'$items', as:'i', in: {$multiply:['$$i.jumlah','$$i.harga_beli']}}}}};
  }
  return Model.aggregate([{$match:{createdAt:{$gte:period.from,$lt:period.until}}}, {$group:group}]);
}
router.get('/dashboard', async (_, res, next) => {
  try {
    const period = periods(new Date());
    const [inventory, kategori, supplier, low, sales, purchases, saleTotals, purchaseTotals] = await Promise.all([
      Produk.aggregate([{$group:{_id:null,count:{$sum:1},stock:{$sum:'$stok'}}}]), Kategori.countDocuments(), Supplier.countDocuments({aktif:true}),
      Produk.find({stok:{$lte:5}}).sort({stok:1,nama_produk:1}).lean(), daily(Penjualan,'total_harga',period,true), daily(Pembelian,'total_biaya',period),
      Penjualan.aggregate([{$group:{_id:null,count:{$sum:1},total:{$sum:'$total_harga'}}}]), Pembelian.aggregate([{$group:{_id:null,total:{$sum:'$total_biaya'}}}])
    ]);
    const today = sales.find(row => row._id === period.today);
    res.json({sukses:true,data:{ jumlah_produk:inventory[0]?.count || 0, total_stok:inventory[0]?.stock || 0, jumlah_kategori:kategori, supplier_aktif:supplier,
      total_penjualan:saleTotals[0]?.total || 0, jumlah_penjualan:saleTotals[0]?.count || 0, total_pembelian:purchaseTotals[0]?.total || 0,
      penjualan_hari_ini:today?.total || 0, pembelian_hari_ini:purchases.find(row => row._id === period.today)?.total || 0,
      laba_hari_ini:today?.incomplete ? null : (today?.total || 0) - (today?.cost || 0), stok_menipis:low,
      mingguan:series(period.days,sales,purchases), bulanan:series(period.months,sales,purchases) }});
  } catch (error) { next(error); }
});
module.exports = { router, periods, series };
