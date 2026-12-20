const { fail, id, integer } = require('./logic');

function purchaseItems(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 100) fail('Pembelian harus berisi 1–100 baris produk.');
  const products = new Set();
  return rows.map(row => {
    const id_produk = id(row?.id_produk);
    if (products.has(id_produk)) fail('Produk tidak boleh berulang dalam pembelian.');
    products.add(id_produk);
    const jumlah = integer(row.jumlah, 'Jumlah', 1);
    const harga_beli_satuan = integer(row.harga_beli_satuan, 'Harga beli satuan');
    return { id_produk, jumlah, harga_beli_satuan, subtotal: integer(jumlah * harga_beli_satuan, 'Subtotal') };
  });
}
function normalizePurchase(doc) {
  if (doc.items?.length) return doc;
  const { id_produk, nama_produk, jumlah, harga_beli_satuan, total_biaya } = doc;
  return { ...doc, items: id_produk ? [{ id_produk, nama_produk, jumlah, harga_beli_satuan, subtotal: total_biaya }] : [] };
}
module.exports = { purchaseItems, normalizePurchase };
