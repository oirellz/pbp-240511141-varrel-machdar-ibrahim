export function purchaseDraft(id_supplier, rows, suppliers, products) {
  if (!suppliers.some(s => s._id === id_supplier && s.aktif)) throw new Error('Pilih supplier aktif.');
  if (!rows.length || rows.length > 100) throw new Error('Pilih 1–100 produk.');
  const seen = new Set();
  let total = 0;
  const items = rows.map(row => {
    const { id_produk } = row;
    if (!products.some(p => p._id === id_produk)) throw new Error('Pilih produk pada setiap baris.');
    if (seen.has(id_produk)) throw new Error('Produk yang sama tidak boleh dipilih dua kali.');
    seen.add(id_produk);
    const jumlah = Number(row.jumlah), harga_beli_satuan = Number(row.harga_beli_satuan);
    if (!Number.isSafeInteger(jumlah) || jumlah < 1) throw new Error('Jumlah harus bilangan bulat positif.');
    if (row.harga_beli_satuan == null || String(row.harga_beli_satuan).trim() === '' || !Number.isSafeInteger(harga_beli_satuan) || harga_beli_satuan < 0) throw new Error('Harga beli harus bilangan bulat minimal nol.');
    total += jumlah * harga_beli_satuan;
    if (!Number.isSafeInteger(total)) throw new Error('Total pembelian terlalu besar.');
    return { id_produk, jumlah, harga_beli_satuan };
  });
  return { id_supplier, items };
}
