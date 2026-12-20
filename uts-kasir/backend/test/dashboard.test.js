const { test } = require('node:test');
const assert = require('node:assert/strict');
const { periods, series } = require('../routes/dashboard');

test('dashboard memakai pergantian tahun dan tengah malam WIB', () => {
  const p = periods(new Date('2025-12-31T17:00:00Z'));
  assert.equal(p.today,'2026-01-01');
  assert.equal(p.days[0],'2025-12-26');
  assert.equal(p.from.toISOString(),'2025-07-31T17:00:00.000Z');
  assert.equal(p.until.toISOString(),'2026-01-01T17:00:00.000Z');
});
test('grafik menjumlah per bulan, menyertakan bulan kosong', () => {
  assert.deepEqual(series(['2025-12','2026-01'], [{_id:'2025-12-04',total:500},{_id:'2025-12-31',total:700}], [{_id:'2026-01-01',total:200}]), [
    {label:'2025-12',penjualan:1200,pembelian:0}, {label:'2026-01',penjualan:0,pembelian:200}]);
});
