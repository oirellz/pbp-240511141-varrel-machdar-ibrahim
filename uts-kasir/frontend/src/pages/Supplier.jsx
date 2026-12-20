import { useState } from 'react';
import { api } from '../api';
import { useAction, useResource } from '../useResource';
import { Alert, DataTable, Field, PageHeader, Panel } from '../components/UI';

import { fields, maxLength, searchSuppliers, supplierPayload } from './supplierForm';
const empty = { kode_supplier:'', nama_supplier:'', telepon:'', alamat:'', nama_kontak:'', aktif:true };

export default function Supplier() {
  const list = useResource('/supplier'), action = useAction();
  const [form, setForm] = useState(empty), [editing, setEditing] = useState(null), [query, setQuery] = useState('');
  function reset() { setEditing(null); setForm(empty); }
  function edit(s) {
    setEditing(s._id);
    setForm({ ...Object.fromEntries(fields.map(([key]) => [key, s[key] ?? ''])), aktif: !!s.aktif });
  }
  function save(e) {
    e.preventDefault();
    const payload = { ...Object.fromEntries(fields.map(([key]) => [key, form[key].trim()])), aktif:form.aktif };
    if (!payload.kode_supplier || !payload.nama_supplier) {
      action.setSuccess(''); action.setError('Kode dan nama supplier wajib diisi.'); return;
    }
    if (editing && !window.confirm('Simpan perubahan supplier ini?')) return;
    action.run(async () => {
      await api(editing ? `/supplier/${editing}` : '/supplier', editing ? 'PUT' : 'POST', payload);
      reset(); await list.reload();
    }, 'Supplier berhasil disimpan.');
  }
  function remove(s) {
    if (!window.confirm(`Hapus supplier ${s.nama_supplier}? Supplier dengan histori pembelian hanya akan dinonaktifkan.`)) return;
    action.run(async () => {
      await api(`/supplier/${s._id}`, 'DELETE'); if (editing === s._id) reset(); await list.reload();
    }, 'Data supplier berhasil diperbarui.');
  }
  return <><PageHeader title="Manajemen Supplier" description="Kelola kontak dan status supplier untuk pembelian barang."/>
    <Alert error={action.error || list.error} success={action.success}/>
    <Panel title={editing ? 'Edit Supplier' : 'Tambah Supplier'}><form onSubmit={save}><fieldset disabled={action.busy} className="row g-3">
      {fields.map(([key,label]) => <div key={key} className="col-12 col-md-6"><Field label={label}><input className="form-control" name={key} type={key === 'telepon' ? 'tel' : 'text'} required={key === 'kode_supplier' || key === 'nama_supplier'} maxLength={120} value={form[key]} onChange={e => setForm({...form,[key]:e.target.value})}/></Field></div>)}
      <div className="col-12"><label><input className="form-check-input me-2" type="checkbox" checked={form.aktif} onChange={e => setForm({...form,aktif:e.target.checked})}/>Aktif</label></div>
      <div className="actions"><button className="btn btn-primary">{action.busy ? 'Memproses…' : editing ? 'Simpan perubahan' : 'Tambah supplier'}</button>{editing && <button className="btn btn-secondary" type="button" onClick={reset}>Batal</button>}</div>
    </fieldset></form></Panel>
    <Panel title="Daftar Supplier"><input className="form-control search mb-3" aria-label="Cari supplier" placeholder="Cari kode, nama, telepon..." value={query} onChange={e=>setQuery(e.target.value)}/>{list.error && <button className="btn btn-outline-secondary mb-2" onClick={list.reload}>Coba lagi</button>}
      <DataTable headers={[...fields.map(([,label]) => label),'Status','Aksi']} empty={!list.data.length} loading={list.loading}>
        {searchSuppliers(list.data, query).map(s => <tr key={s._id}>{fields.map(([key]) => <td key={key}>{s[key] || '—'}</td>)}<td>{s.aktif ? 'Aktif' : 'Nonaktif'}</td><td><div className="actions"><button className="btn btn-warning btn-sm" disabled={action.busy} onClick={() => edit(s)}>Edit</button><button className="btn btn-danger btn-sm" disabled={action.busy} onClick={() => remove(s)}>Hapus</button></div></td></tr>)}
      </DataTable></Panel></>;
}
