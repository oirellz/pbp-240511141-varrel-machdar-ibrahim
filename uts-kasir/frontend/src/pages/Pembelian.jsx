import { useRef, useState } from 'react';
import { api, rupiah } from '../api';
import { useResource, useAction } from '../useResource';
import { Alert, PageHeader, Panel, Field } from '../components/UI';
import Report from '../components/Report';
import { purchaseDraft } from './purchaseForm';

const blank = key => ({ key, id_produk:'', jumlah:'1', harga_beli_satuan:'' });
export default function Pembelian() {
  const suppliers = useResource('/supplier'), products = useResource('/produk'), action = useAction();
  const [supplier, setSupplier] = useState(''), [rows, setRows] = useState([blank(0)]), [revision, refresh] = useState(0);
  const sequence = useRef(1), active = suppliers.data.filter(s => s.aktif);
  const loading = suppliers.loading || products.loading, error = suppliers.error || products.error;
  const total = rows.reduce((sum, r) => sum + Number(r.jumlah) * Number(r.harga_beli_satuan), 0);
  function change(key, patch) { setRows(current => current.map(r => r.key === key ? {...r,...patch} : r)); }
  function add() { const row = blank(sequence.current++); setRows(current => [...current,row]); }
  function save(e) {
    e.preventDefault();
    let payload;
    try { payload = purchaseDraft(supplier, rows, suppliers.data, products.data); }
    catch (err) { action.setSuccess(''); action.setError(err.message); return; }
    if (!window.confirm(`Simpan pembelian ${rows.length} produk senilai ${rupiah(total)} dan tambahkan stok?`)) return;
    action.run(async () => {
      await api('/pembelian', 'POST', payload);
      setRows([blank(sequence.current++)]); setSupplier(''); refresh(n => n + 1); await products.reload();
    }, 'Pembelian berhasil disimpan. Stok dan harga beli produk telah diperbarui.');
  }
  return <><PageHeader title="Manajemen Pembelian" description="Catat pembelian dari supplier dan tambah stok produk."/>
    <Alert error={action.error || error} success={action.success}/>
    <Panel title="Tambah Transaksi Pembelian">
      {error && <button className="btn btn-outline-secondary mb-2" onClick={() => { suppliers.reload(); products.reload(); }}>Coba lagi</button>}
      {loading ? <p role="status">Memuat supplier dan produk…</p> : !error && (!active.length || !products.data.length) && <p>Tambahkan supplier aktif dan produk terlebih dahulu.</p>}
      <form onSubmit={save}><fieldset disabled={action.busy || loading || !!error || !active.length || !products.data.length}>
        <Field label="Supplier aktif"><select required className="form-select" value={supplier} onChange={e => setSupplier(e.target.value)}><option value="">Pilih supplier</option>{active.map(s => <option key={s._id} value={s._id}>{s.kode_supplier} — {s.nama_supplier}</option>)}</select></Field>
        {rows.map((row,i) => <fieldset key={row.key} className="border rounded p-3 my-3"><legend className="float-none w-auto fs-6 px-1">Produk {i+1}</legend><div className="row g-2 align-items-end">
          <div className="col-12 col-md-5"><Field label="Pilih produk"><select required className="form-select" value={row.id_produk} onChange={e => change(row.key,{id_produk:e.target.value,harga_beli_satuan:products.data.find(p => p._id === e.target.value)?.harga_beli ?? ''})}><option value="">Pilih produk</option>{products.data.map(p => <option key={p._id} value={p._id} disabled={rows.some(r => r.key !== row.key && r.id_produk === p._id)}>{p.nama_produk}</option>)}</select></Field></div>
          <div className="col-12 col-md-2"><Field label="Jumlah"><input required className="form-control" type="number" min="1" step="1" value={row.jumlah} onChange={e => change(row.key,{jumlah:e.target.value})}/></Field></div>
          <div className="col-12 col-md-3"><Field label="Harga beli satuan"><input required className="form-control" type="number" min="0" step="1" value={row.harga_beli_satuan} onChange={e => change(row.key,{harga_beli_satuan:e.target.value})}/></Field></div>
          <div className="col-12 col-md-2"><button className="btn btn-outline-danger" type="button" disabled={rows.length === 1} onClick={() => setRows(rows.filter(r => r.key !== row.key))}>Hapus baris</button></div>
        </div><small>Subtotal: {rupiah(row.jumlah * row.harga_beli_satuan)}</small></fieldset>)}
        <button className="btn btn-outline-primary" type="button" disabled={rows.length >= Math.min(products.data.length,100)} onClick={add}>Tambah produk</button>
        <p className="my-3">Total biaya: <strong>{rupiah(total)}</strong></p><button className="btn btn-success">{action.busy ? 'Menyimpan…' : 'Simpan transaksi'}</button>
      </fieldset></form>
    </Panel><Report key={revision} type="pembelian"/></>;
}
