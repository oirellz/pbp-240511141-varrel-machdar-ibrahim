import { useState } from 'react';
import { api, rupiah, tanggal } from '../api';
import { useAction, useResource } from '../useResource';
import { amount, filterReport, lines, periodRange, reportCsv, summarize, supplierKey } from '../report';
import { Alert, DataTable, Field, Panel } from './UI';
import PrintProof from './PrintProof';

const initial = { from: '', to: '', month: '', supplier: '', query: '' };
export default function Report({ type }) {
  const purchase = type === 'pembelian', label = purchase ? 'Pembelian' : 'Penjualan';
  const list = useResource(`/${type}`), action = useAction();
  const [filters, setFilters] = useState(initial);
  const field = key => ({ value: filters[key], onChange: e => setFilters({ ...filters, [key]: e.target.value }) });
  const rows = filterReport(list.data, filters), summary = summarize(rows, purchase);
  const suppliers = new Map(list.data.map(r => [supplierKey(r), r.nama_supp]));
  function download() {
    const url = URL.createObjectURL(new Blob([reportCsv(rows, purchase)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `laporan-${type}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function remove(row) {
    if (!confirm(`Hapus histori ${type} ini? Stok tidak berubah dan total dashboard akan berubah.`)) return;
    await action.run(async () => { await api(`/${type}/${row._id}`, 'DELETE'); await list.reload(); }, 'Histori berhasil dihapus.');
  }
  return <Panel title={`Laporan ${label}`}>
    <Alert error={action.error || list.error} success={action.success}/>
    <div className="report-filters">
      <Field label="Dari tanggal (WIB)"><input className="form-control" type="date" max={filters.to} {...field('from')}/></Field>
      <Field label="Sampai tanggal (WIB)"><input className="form-control" type="date" min={filters.from} {...field('to')}/></Field>
      <Field label="Bulan (WIB)"><input className="form-control" type="month" {...field('month')}/></Field>
      {purchase && <Field label="Supplier"><select className="form-select" {...field('supplier')}><option value="">Semua supplier</option>{[...suppliers].map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></Field>}
      <Field label="Cari transaksi atau produk"><input type="search" className="form-control" {...field('query')}/></Field>
      <button className="btn btn-outline-secondary" onClick={() => setFilters(initial)}>Reset filter</button>
      <button className="btn btn-outline-success" onClick={download} disabled={list.loading || !rows.length}>Ekspor CSV</button><button className="btn btn-outline-primary" onClick={()=>window.print()} disabled={!rows.length}>Cetak laporan</button>
    </div>
    <div className="report-summary"><span>Transaksi: <strong>{summary.count}</strong></span><span>Unit: <strong>{summary.quantity}</strong></span>{purchase && <span>Supplier: <strong>{summary.suppliers}</strong></span>}{!purchase && <span>Produk terlaris: <strong>{summary.bestSeller?.[0] || '—'} ({summary.bestSeller?.[1] || 0})</strong></span>}<span>{purchase ? 'Total pembelian' : 'Omzet'}: <strong>{rupiah(summary.total)}</strong></span>
      {!purchase && <span>Laba kotor: <strong>{summary.missingCost ? 'Tidak tersedia' : rupiah(summary.profit)}</strong>{summary.missingCost > 0 && ` · ${summary.missingCost} baris tanpa harga beli.`}</span>}
    </div>
    <DataTable headers={['ID Transaksi', 'Tanggal (WIB)', ...(purchase ? ['Supplier'] : []), 'Detail Produk', 'Total', ...(purchase ? [] : ['Bayar', 'Kembali']), 'Aksi']} loading={list.loading} empty={!rows.length} message="Tidak ada transaksi yang sesuai.">
      {rows.map(row => <tr key={row._id}><td title={row._id}>#{row._id.slice(-8).toUpperCase()}</td><td>{tanggal(row.createdAt)}</td>{purchase && <td>{row.nama_supp}</td>}
        <td>{lines(row).map((i,n) => <div key={n}>{i.nama_produk} ({i.jumlah} × {rupiah(purchase ? i.harga_beli_satuan : i.harga_jual)}) = {rupiah(i.subtotal)}</div>)}</td>
        <td>{rupiah(amount(row, purchase))}</td>{!purchase && <><td>{rupiah(row.uang_bayar)}</td><td>{rupiah(row.uang_kembali)}</td></>}
        <td><div className="report-actions"><PrintProof row={row} purchase={purchase} reprint={!purchase}/><button className="btn btn-danger btn-sm" disabled={action.busy} onClick={() => remove(row)}>Hapus</button></div></td></tr>)}
    </DataTable></Panel>;
}
