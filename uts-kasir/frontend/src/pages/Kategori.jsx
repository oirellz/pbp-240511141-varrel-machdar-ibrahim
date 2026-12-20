import { useState } from 'react';
import { api } from '../api';
import { useResource,useAction } from '../useResource';
import { Alert, PageHeader, Panel, DataTable, Field } from '../components/UI';
export default function Kategori() {
  const list=useResource('/kategori'), a=useAction();const [nama,setNama]=useState(''),[edit,setEdit]=useState(null);
  function reset(){setNama('');setEdit(null);}
  async function save(e){e.preventDefault();await a.run(async()=>{await api(edit?`/kategori/${edit}`:'/kategori',edit?'PUT':'POST',{nama_kategori:nama});reset();await list.reload();},edit?'Kategori berhasil diperbarui.':'Kategori berhasil ditambah.');}
  async function remove(k){if(!confirm(`Hapus kategori ${k.nama_kategori}?`))return;await a.run(async()=>{await api(`/kategori/${k._id}`,'DELETE');if(edit===k._id)reset();await list.reload();},'Kategori berhasil dihapus.');}
  return <><PageHeader title="Manajemen Kategori" description="Tambah, ubah, dan hapus kategori produk."/><Alert error={a.error||list.error} success={a.success}/><Panel title={edit?'Edit Kategori':'Tambah Kategori'}><form className="form-inline" onSubmit={save}><Field label="Nama Kategori"><input className="form-control" required maxLength={120} value={nama} onChange={e=>setNama(e.target.value)} placeholder="Nama kategori baru"/></Field><div className="actions"><button disabled={a.busy} className={`btn ${edit?'btn-warning':'btn-primary'}`}>{edit?'Update':'Tambah'}</button>{edit&&<button type="button" className="btn btn-secondary" onClick={reset}>Batal</button>}</div></form></Panel><Panel title="Daftar Kategori"><DataTable headers={['No','Nama Kategori','Aksi']} loading={list.loading} empty={!list.data.length}>{list.data.map((k,i)=><tr key={k._id}><td>{i+1}</td><td>{k.nama_kategori}</td><td><div className="actions"><button className="btn btn-warning btn-sm" disabled={a.busy} onClick={()=>{setEdit(k._id);setNama(k.nama_kategori);}}>Edit</button><button className="btn btn-danger btn-sm" disabled={a.busy} onClick={()=>remove(k)}>Hapus</button></div></td></tr>)}</DataTable></Panel></>;
}
