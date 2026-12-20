import { useState, useEffect } from 'react';
import Navbar, { menus } from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Produk from './pages/Produk';
import Kategori from './pages/Kategori';
import Kasir from './pages/Kasir';
import Penjualan from './pages/Penjualan';
import Pembelian from './pages/Pembelian';
import Supplier from './pages/Supplier';
const pages = { supplier:Supplier, dashboard:Dashboard, produk:Produk, kategori:Kategori, kasir:Kasir, penjualan:Penjualan, pembelian:Pembelian };
const current = () => menus.some(([key])=>key===location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard';
export default function App() {
  const [page,setPage] = useState(current);
  useEffect(()=>{const update=()=>setPage(current());window.addEventListener('hashchange',update);return ()=>window.removeEventListener('hashchange',update);},[]);
  const Page = pages[page];
  return <><Navbar page={page} onNavigate={setPage}/><main className="container main-content"><Page key={page}/></main><footer className="container footer">Toko App · Sistem Kasir Full-Stack</footer></>;
}
