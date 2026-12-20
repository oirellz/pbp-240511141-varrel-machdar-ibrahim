import { useState } from 'react';
import { rupiah } from '../api';
import { Panel } from './UI';
import './turnover.css';

function labelFor(value) {
  const month = value.length === 7;
  return new Intl.DateTimeFormat('id-ID', month ? {month:'short', year:'numeric', timeZone:'Asia/Jakarta'} : {day:'numeric',month:'short',timeZone:'Asia/Jakarta'}).format(new Date(`${value}${month ? '-01' : ''}T12:00:00+07:00`));
}
export default function TurnoverChart({ weekly, monthly }) {
  const [period,setPeriod] = useState('mingguan');
  const rows = (period === 'mingguan' ? weekly : monthly) || [];
  const max = Math.max(1,...rows.flatMap(row => [row.penjualan,row.pembelian]));
  return <Panel title="Penjualan dan pembelian"><div className="actions mb-3" role="group" aria-label="Periode grafik">{[['mingguan','7 hari terakhir'],['bulanan','6 bulan terakhir']].map(([key,label]) => <button key={key} className={`btn btn-sm ${period === key ? 'btn-dark' : 'btn-outline-secondary'}`} aria-pressed={period === key} onClick={()=>setPeriod(key)}>{label}</button>)}</div>
    {!rows.some(row=>row.penjualan || row.pembelian) && <p className="text-secondary small">Tidak ada omzet atau pengeluaran pada periode ini.</p>}
    <table className="turnover"><caption className="visually-hidden">Perbandingan nilai transaksi dalam Rupiah (WIB)</caption><thead><tr><th>Periode</th><th>Penjualan</th><th>Pembelian</th></tr></thead><tbody>{rows.map(row=><tr key={row.label}><th scope="row">{labelFor(row.label)}</th>{['penjualan','pembelian'].map(kind=><td key={kind}>{rupiah(row[kind])}<span aria-hidden="true" className={`turnover-bar ${kind}`} style={{width:`${100*row[kind]/max}%`}}/></td>)}</tr>)}</tbody></table>
  </Panel>;
}
