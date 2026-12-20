import test from 'node:test';
import assert from 'node:assert/strict';
import { filterReport, reportCsv, summarize, lines } from './src/report.js';

const rows = ['2026-11-30T16:59:59Z', '2026-11-30T17:00:00Z', '2026-12-01T16:59:59Z', '2026-12-01T17:00:00Z'].map((createdAt, i) => ({ createdAt, _id: `id${i}`, id_supplier: i === 2 ? 'B' : 'A', nama_supp: 'Nama sama', items: [{ nama_produk: 'Kopi' }] }));
test('inclusive WIB date range, month, supplier identity and product search intersect', () => {
  assert.deepEqual(filterReport(rows, { from:'2026-12-01', to:'2026-12-01', month:'2026-12', supplier:'A', query:' kOPi ' }), [rows[1]]);
  assert.deepEqual(filterReport(rows, { month:'2026-11' }), [rows[0]]);
});
test('missing snapshot does not inflate profit; free inventory still counts', () => {
  const sale = { total_harga: 120, items:[{ jumlah:2, subtotal:80, harga_beli:25 }, { jumlah:1, subtotal:20 }, { jumlah:1, subtotal:20, harga_beli:0 }] };
  assert.deepEqual(summarize([sale], false), { count:1, quantity:4, total:120, profit:50, missingCost:1 });
});
test('purchase CSV quotes names, neutralizes formulas and counts transaction total once', () => {
  const r = { ...rows[1], total_biaya:120, items:[{ nama_produk:'=1+2', harga_beli_satuan:20, jumlah:2, subtotal:40 }, { nama_produk:'Kopi, "A"', harga_beli_satuan:80, jumlah:1, subtotal:80 }] };
  const csv = reportCsv([r], true);
  assert.match(csv, /"'=1\+2","2","20","40","120"/);
  assert.match(csv, /"Kopi, ""A""","1","80","80",""$/);
  assert.match(csv, /2026-12-01/);
});
test('legacy single-product purchases retain line totals', () => {
  const old = { nama_produk:'Kopi', jumlah:2, harga_beli_satuan:20, total_biaya:40, items:[] };
  assert.equal(lines(old)[0].subtotal,40);
  assert.equal(summarize([old],true).quantity,2);
});
