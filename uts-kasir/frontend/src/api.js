export async function api(path, method = 'GET', body) {
  let response;
  try { response = await fetch(`${import.meta.env.VITE_API_URL || '/api'}${path}`, { method, ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) }); }
  catch { throw new Error('Tidak dapat menghubungi backend. Pastikan server Express berjalan.'); }
  let result;
  try { result = await response.json(); } catch { throw new Error('Respons API tidak valid. Periksa server backend.'); }
  if (!response.ok || !result.sukses) throw new Error(result.pesan || 'Permintaan gagal.');
  return result.data;
}
export const rupiah = n => new Intl.NumberFormat('id-ID', { style:'currency', currency:'IDR', maximumFractionDigits:0 }).format(n || 0);
export const tanggal = value => new Date(value).toLocaleString('id-ID', { dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Jakarta' });
