import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { rupiah, tanggal } from '../api';
import { amount, lines } from '../report';
import './receipt.css';

function shortTransactionNumber(row) {
  if (row.nomor_transaksi) return row.nomor_transaksi;
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date(row.createdAt)).replaceAll('-', '');
  return `TRX-${date}-${String(row._id || '').slice(-6).toUpperCase()}`;
}

function Receipt({ row, purchase }) {
  return <article className="receipt-paper" aria-label="Struk transaksi">
    <header><h2>Toko App</h2><p>{purchase ? 'Bukti pembelian' : 'Struk penjualan'}</p></header>
    <div>No. transaksi: {shortTransactionNumber(row)}</div><div>{tanggal(row.createdAt)} WIB</div>
    {purchase && <div>Supplier: {row.nama_supp}</div>}
    <div className="receipt-rule" />
    <ul>{lines(row).map((item, index) => <li key={`${item.id_produk || item.nama_produk}-${index}`}>
      <strong>{item.nama_produk}</strong>
      <div className="receipt-line"><span>{item.jumlah} x {rupiah(purchase ? item.harga_beli_satuan : item.harga_jual)}</span><span>{rupiah(item.subtotal)}</span></div>
    </li>)}</ul>
    <div className="receipt-rule" />
    <div className="receipt-line receipt-total"><strong>Total pembayaran</strong><strong>{rupiah(amount(row, purchase))}</strong></div>
    {!purchase && <><div className="receipt-line"><span>Uang diterima</span><span>{rupiah(row.uang_bayar)}</span></div><div className="receipt-line"><span>Kembalian</span><span>{rupiah(row.uang_kembali)}</span></div></>}
    <p className="receipt-thanks">Terima kasih telah berbelanja.</p>
  </article>;
}

export default function PrintProof({ row, purchase = false, reprint = false }) {
  const [printing, setPrinting] = useState(false);
  const printed = useRef(false);
  useEffect(() => {
    if (!printing || printed.current) return undefined;
    printed.current = true;
    document.body.classList.add('receipt-printing');
    let fallback;
    const done = () => { window.cancelAnimationFrame(frame); window.clearTimeout(fallback); document.body.classList.remove('receipt-printing'); setPrinting(false); printed.current = false; };
    const frame = window.requestAnimationFrame(() => { window.print(); fallback = window.setTimeout(done, 60000); });
    window.addEventListener('afterprint', done, { once: true });
    return () => { window.cancelAnimationFrame(frame); window.clearTimeout(fallback); window.removeEventListener('afterprint', done); document.body.classList.remove('receipt-printing'); };
  }, [printing]);
  const content = printing ? createPortal(<div className="receipt-print-root"><Receipt row={row} purchase={purchase} /></div>, document.body) : null;
  return <>{<button type="button" className="btn btn-outline-primary btn-sm" onClick={() => { if (!printing) setPrinting(true); }}>{purchase ? 'Cetak bukti pembelian' : reprint ? 'Cetak ulang struk' : 'Cetak Struk'}</button>}{content}</>;
}
