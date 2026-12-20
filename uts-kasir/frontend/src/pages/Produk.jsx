import { useState } from 'react';
import { api } from '../api';
import { useResource,useAction } from '../useResource';
import { Alert, PageHeader, Panel } from '../components/UI';
import ProductForm from '../components/ProductForm';
import ProductTable from '../components/ProductTable';
const empty={nama_produk:'',id_kategori:'',harga_beli:'',harga_jual:'',stok:''};
export default function Produk(){
  const list=useResource('/produk'), cats=useResource('/kategori'), a=useAction(); const [form,setForm]=useState(empty),[editing,setEditing]=useState(null),[search,setSearch]=useState('');
  function reset(){setEditing(null);setForm(empty);}
  function edit(p){setEditing(p._id);setForm({nama_produk:p.nama_produk,id_kategori:p.id_kategori?._id||'',harga_beli:p.harga_beli,harga_jual:p.harga_jual,stok:p.stok});window.scrollTo({top:0,behavior:'smooth'});}
  async function save(e){e.preventDefault();await a.run(async()=>{await api(editing?`/produk/${editing}`:'/produk',editing?'PUT':'POST',form);reset();await list.reload();},editing?'Produk berhasil diperbarui.':'Produk berhasil ditambah.');}
  async function remove(p){if(!confirm(`Hapus produk ${p.nama_produk}?`))return;await a.run(async()=>{await api(`/produk/${p._id}`,'DELETE');if(editing===p._id)reset();await list.reload();},'Produk berhasil dihapus.');}
  return <><PageHeader title="Manajemen Produk" description="Kelola data produk, harga beli, harga jual, dan stok."/><Alert error={a.error||list.error||cats.error} success={a.success}/><Panel title={editing?'Edit Produk':'Tambah Produk'}>{!cats.loading&&!cats.data.length&&<p className="small text-secondary">Buat kategori terlebih dahulu di menu Kategori.</p>}<ProductForm form={form} setForm={setForm} categories={cats.data} edit={editing} busy={a.busy} save={save} reset={reset}/></Panel><Panel title="Daftar Produk"><input className="form-control search mb-3" aria-label="Cari produk" placeholder="Cari nama produk..." value={search} onChange={e=>setSearch(e.target.value)}/><ProductTable products={list.data.filter(p=>p.nama_produk.toLowerCase().includes(search.toLowerCase()))} loading={list.loading} edit={edit} remove={remove} busy={a.busy}/></Panel></>;
}
