import { PageHeader } from '../components/UI';
import Report from '../components/Report';

export default function Penjualan() {
  return <><PageHeader title="Histori Penjualan" description="Daftar transaksi yang telah diselesaikan di kasir."/><Report type="penjualan"/></>;
}
