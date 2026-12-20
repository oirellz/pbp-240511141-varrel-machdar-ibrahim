function fail(message, status = 400) { const error = new Error(message); error.status = status; throw error; }
function integer(value, label, min = 0) {
  if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') fail(`${label} wajib diisi.`);
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < min) fail(`${label} harus bilangan bulat minimal ${min}.`);
  return n;
}
function text(value, label) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 120) fail(`${label} wajib diisi (maks. 120 karakter).`);
  return value.trim();
}
function id(value) {
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) fail('ID tidak valid.');
  return value.toLowerCase();
}
function cart(items) {
  if (!Array.isArray(items) || !items.length || items.length > 100) fail('Keranjang harus berisi 1–100 baris produk.');
  const quantities = new Map();
  for (const item of items) {
    const key = id(item?.id_produk);
    quantities.set(key, integer((quantities.get(key) || 0) + integer(item.jumlah, 'Jumlah', 1), 'Jumlah', 1));
  }
  return [...quantities].map(([id_produk, jumlah]) => ({ id_produk, jumlah }));
}
function checkout(items, bayar) {
  const total_harga = integer(items.reduce((sum, item) => sum + item.subtotal, 0), 'Total');
  const uang_bayar = integer(bayar, 'Uang bayar');
  if (uang_bayar < total_harga) fail('Uang bayar kurang dari total belanja.');
  return { total_harga, uang_bayar, uang_kembali: uang_bayar - total_harga };
}
module.exports = { fail, integer, text, id, cart, checkout };
