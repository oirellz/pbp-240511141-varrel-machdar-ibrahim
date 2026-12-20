const dayFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' });
export const wibDay = value => dayFormat.format(new Date(value));
export const lines = row => row.items?.length ? row.items : row.nama_produk ? [{ ...row, subtotal: row.total_biaya }] : [];
export const amount = (row, purchase) => purchase ? row.total_biaya : row.total_harga;
export const supplierKey = row => row.id_supplier || row.nama_supp;
export function periodRange({ period = 'all', from = '', to = '' }, now = new Date()) {
  if (period === 'range') {
    const valid = day => /^\d{4}-\d\d-\d\d$/.test(day) && !isNaN(Date.parse(day)) && new Date(day).toISOString().slice(0,10) === day;
    if (!valid(from) || !valid(to) || from > to) return { error: 'Isi kedua tanggal dengan benar. Tanggal akhir tidak boleh sebelum tanggal awal.' };
    return { from, to };
  }
  if (period === 'all') return {};
  const day = wibDay(now), date = new Date(day + 'T00:00:00Z');
  const offset = n => new Date(date.getTime() + n * 86400000).toISOString().slice(0,10);
  if (period === 'week') { const monday = -((date.getUTCDay() + 6) % 7); return { from: offset(monday), to: offset(monday + 6) }; }
  if (period === 'month') { date.setUTCMonth(date.getUTCMonth() + 1, 0); return { from: day.slice(0,8) + '01', to: offset(0) }; }
  return { from: day, to: day };
}
export function filterReport(rows, { from, to, supplier, query, error, month = '' }) {
  if (error) return [];
  const search = query?.trim().toLocaleLowerCase('id-ID');
  return rows.filter(row => {
    const day = wibDay(row.createdAt);
    return (!from || day >= from) && (!to || day <= to) && (!month || day.startsWith(month)) &&
      (!supplier || supplierKey(row) === supplier) && (!search || [row._id, row.nama_supp, ...lines(row).map(i => i.nama_produk)].some(s => s?.toLocaleLowerCase('id-ID').includes(search)));
  });
}
export function summarize(rows, purchase) {
  const summary = { count: rows.length, total: 0, quantity: 0, profit: 0, missingCost: 0 };
  const products = new Map();
  const suppliers = new Set();
  for (const row of rows) {
    summary.total += amount(row, purchase);
    if (purchase) suppliers.add(supplierKey(row));
    for (const i of lines(row)) {
      summary.quantity += i.jumlah;
      const key = i.id_produk || i.nama_produk;
      products.set(key, (products.get(key) || 0) + i.jumlah);
      if (!purchase && i.harga_beli == null) summary.missingCost++;
      else if (!purchase) summary.profit += i.subtotal - i.harga_beli * i.jumlah;
    }
  }
  return summary;
}
function cell(value) {
  const text = typeof value === 'string' && /^\s*[=+@-]|^[\t\r\n]/.test(value) ? `'${value}` : String(value ?? '');
  return `"${text.replaceAll('"', '""')}"`;
}
export function reportCsv(rows, purchase) {
  const header = ['ID Transaksi', 'Tanggal (WIB)', ...(purchase ? ['Supplier'] : []), 'Produk', 'Jumlah', 'Harga Satuan', 'Subtotal', ...(purchase ? [] : ['Harga Beli Satuan', 'Laba Kotor']), 'Total Transaksi'];
  const data = rows.flatMap(r => lines(r).map((i, index) => [r._id, wibDay(r.createdAt), ...(purchase ? [r.nama_supp] : []), i.nama_produk, i.jumlah, purchase ? i.harga_beli_satuan : i.harga_jual, i.subtotal, ...(purchase ? [] : [i.harga_beli, i.harga_beli == null ? null : i.subtotal - i.harga_beli * i.jumlah]), index === 0 ? amount(r, purchase) : null]));
  return '\uFEFF' + [header, ...data].map(row => row.map(cell).join(',')).join('\r\n');
}
