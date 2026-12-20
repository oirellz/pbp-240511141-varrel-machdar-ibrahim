# Toko App — Sistem Kasir Full-Stack KELOMPOK 1

Konversi project `crud-kasir` (PHP + MySQL + Bootstrap) menjadi React + Vite, Express.js, dan MongoDB untuk UTS PBP pertemuan 8. Antarmuka mempertahankan konsep navbar gelap, tabel Bootstrap, form manajemen barang, dan keranjang kasir dua kolom dari project asli.

## Fitur
- Dashboard: produk, kategori, supplier aktif, stok menipis (≤ 5), omzet, pembelian dan estimasi laba hari ini (WIB). Grafik membandingkan penjualan dengan pembelian untuk 7 hari terakhir atau 6 bulan terakhir, termasuk periode tanpa transaksi.
- Produk: tambah, lihat, ubah, hapus, cari berdasarkan nama; kategori, harga beli/jual, stok.
- Kategori: CRUD lengkap. Kategori yang masih digunakan tidak dapat dihapus.
- Kasir: pilih produk, jumlah, tambah/hapus keranjang, hitung total, bayar, kembalian, simpan transaksi dan kurangi stok.
- Struk: pratinjau sesudah checkout atau dari histori. Cetak ulang hanya menggunakan transaksi tersimpan; tidak mengubah stok atau pembayaran. Pilih kertas thermal sesuai pratinjau dan matikan header/footer bawaan browser.
- Laporan penjualan: filter hari ini, mingguan, bulanan, rentang tanggal, atau semua. Ringkasan transaksi, unit, omzet, modal, laba kotor, dan produk terlaris. Modal memakai harga beli saat checkout. Jika snapshot modal tidak lengkap, modal dan laba periode tersebut **tidak tersedia**, bukan nol. Tombol cetak memakai baris hasil filter.
- Supplier: kode, nama, telepon, alamat, kontak, status, pencarian dan pengelolaan data. Supplier nonaktif tidak dapat dipakai untuk pembelian baru.
- Pembelian: pilih supplier aktif, masukkan beberapa produk beserta jumlah dan harga satuannya. Stok, harga beli baru, dan bukti transaksi disimpan bersama. Pembelian format lama tetap terbaca tanpa migrasi.
- Laporan pembelian: filter periode dan supplier, total transaksi, pengeluaran, unit masuk, dan jumlah supplier. Kedua laporan mendukung cetak dan ekspor CSV dari hasil filter yang sama. Semua tanggal laporan menggunakan Asia/Jakarta.

## Prasyarat
- Node.js 22 LTS atau versi kompatibel (minimal 20; Node 22 disarankan), npm, VS Code.
- MongoDB Atlas (cluster yang mendukung transaksi) atau MongoDB lokal dalam mode replica set. MongoDB lokal standalone tidak mendukung transaksi multi-dokumen yang dipakai untuk checkout/restock.
- Koneksi internet untuk instalasi dependensi dan MongoDB Atlas.

## Instalasi dan menjalankan (Windows / PowerShell)

Ekstrak ZIP, buka folder `uts-kasir` di VS Code. Buka terminal pertama:

```powershell
cd backend
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Buka `backend/.env` dan isi `MONGODB_URI` dengan connection string milik sendiri. Gunakan database baru `kasir_db` agar data LKP 4B tidak tercampur. Contoh format (bukan kredensial asli):

```env
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/kasir_db?retryWrites=true&w=majority
PORT=3000
FRONTEND_ORIGIN=http://localhost:5173
```

Di Atlas, pastikan database user memiliki izin readWrite untuk database ini dan IP saat ini masuk Network Access. Ganti placeholder sesuai connection string Atlas. Password yang memiliki karakter khusus harus di-URL-encode. Jangan memasukkan `.env` ke GitHub.

Opsional, isi produk dan kategori contoh (bukan data asli MySQL):

```powershell
npm run seed
```

Jalankan backend:

```powershell
npm run dev
```

Tunggu pesan `MongoDB terhubung`. Cek API di `http://localhost:3000/api/health`. Buka terminal kedua dari folder root `uts-kasir`:

```powershell
cd frontend
npm install
npm run dev
```

Buka **http://localhost:5173**. Biarkan kedua terminal berjalan. Vite meneruskan request `/api` ke backend port 3000. Jika port berubah, sesuaikan `vite.config.js` dan `.env`. Untuk build frontend: `npm run build` (di folder frontend); untuk mencoba build lokal: `npm run preview`.

## Arsitektur dan struktur

```text
uts-kasir/
├── frontend/
│   ├── src/
│   │   ├── components/    # Navbar, UI, ProductForm, ProductTable, Cart
│   │   ├── pages/         # Dashboard, Produk, Kategori, Kasir, Penjualan, Pembelian
│   │   ├── api.js         # Fetch REST API
│   │   ├── useResource.js # State loading, error, mutasi
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   ├── vite.config.js
│   └── package.json
├── backend/
│   ├── models/index.js    # Schema Mongoose
│   ├── routes/index.js    # Endpoint REST API
│   ├── logic.js           # Validasi dan hitung transaksi
│   ├── server.js
│   ├── seed.js
│   ├── test/logic.test.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

React menggunakan `useState`, `useEffect`, props dan komponen terpisah. Fetch menghubungkan React ke Express, lalu Express menggunakan Mongoose untuk MongoDB. Data produk, kategori, penjualan dan pembelian disimpan di database. Keranjang sementara ada di state React dan hilang ketika meninggalkan halaman kasir atau refresh; selesaikan transaksi dahulu. Nama dan harga barang disalin ke detail transaksi agar histori tetap terbaca walaupun produk berubah/dihapus.

## Dokumentasi API
Base URL: `http://localhost:3000/api`. Respons sukses berbentuk `{"sukses":true,"data":...}`; kegagalan `{"sukses":false,"pesan":"..."}`.

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /health | Cek server |
| GET | /dashboard | Ringkasan |
| GET, POST | /kategori | Lihat/tambah kategori |
| GET, PUT, DELETE | /kategori/:id | Lihat/ubah/hapus kategori |
| GET, POST | /produk | Lihat/tambah produk |
| GET, PUT, DELETE | /produk/:id | Lihat/ubah/hapus produk |
| GET, POST | /penjualan | Histori/checkout |
| GET, DELETE | /penjualan/:id | Detail transaksi / hapus histori (bukan pembatalan stok) |
| GET, POST | /pembelian | Histori/restock |
| GET, DELETE | /pembelian/:id | Detail pembelian / hapus histori (bukan pembatalan stok) |
| GET, POST | /supplier | Daftar / tambah supplier |
| GET, PUT, DELETE | /supplier/:id | Detail / edit / hapus atau nonaktifkan supplier |

Contoh body JSON:

```json
{"nama_kategori":"Minuman"}
```

```json
{"nama_produk":"Air Mineral","id_kategori":"ISI_ID_KATEGORI","harga_beli":2500,"harga_jual":4000,"stok":30}
```

```json
{"items":[{"id_produk":"ISI_ID_PRODUK","jumlah":2}],"uang_bayar":10000}
```

```json
{"kode_supplier":"SUP-01","nama_supplier":"Pemasok Minuman","telepon":"0215550100","alamat":"Jakarta","nama_kontak":"Rina","aktif":true}
```

```json
{"id_supplier":"ISI_ID_SUPPLIER","items":[{"id_produk":"ISI_ID_PRODUK","jumlah":10,"harga_beli_satuan":2300}]}
```

Ganti `ISI_ID_KATEGORI` dan `ISI_ID_PRODUK` dengan `_id` MongoDB yang nyata. PUT produk menerima kelima field lengkap. Harga dihitung ulang di server berdasarkan harga database; client tidak menentukan subtotal. Operasi checkout dan restock menggunakan transaksi MongoDB untuk memastikan histori dan perubahan stok tersimpan bersama. Status 400 untuk input tidak valid, 404 untuk data tidak ditemukan, 409 untuk konflik (mis. stok kurang, kategori digunakan, nama kategori duplikat), 201 untuk create.

## Skenario pengujian UTS

| Skenario | Hasil yang diharapkan |
|---|---|
| Tambah kategori dan produk dengan stok 30, harga jual Rp4.000 | Data muncul di tabel |
| Edit harga/stok produk | Data terbaru tampil |
| Buat produk uji lalu hapus | Produk hilang dari daftar |
| Checkout 2 barang @ Rp4.000, bayar Rp10.000 | Total Rp8.000, kembali Rp2.000, stok 28, histori tercatat |
| Checkout lebih dari stok atau pembayaran kurang | Ditolak, tidak ada transaksi baru |
| Pembelian 10 unit dengan harga beli Rp2.300 | Stok 38, harga beli Rp2.300, histori Rp23.000 |
| Refresh dan restart server | Data yang sudah tersimpan tetap ada |
| Lebar layar 375px, 768px, dan desktop | Form dan keranjang menyesuaikan; tabel bisa digeser |

Jalankan `npm test` dari folder backend dan frontend masing-masing; jalankan `npm run build` dari frontend. Jangan memakai database operasional untuk skenario uji yang mengubah stok. Untuk uji cetak fisik, pilih printer thermal dan pastikan nomor transaksi pada hasil cetak ulang sama dengan struk awal.

## Pengumpulan UTS
- React dengan minimal 3 komponen: tersedia `Navbar`, `ProductForm`, `ProductTable`, `Cart`, dan komponen UI bersama.
- Express + MongoDB: backend Mongoose, REST API.
- Minimal 3 operasi CRUD: produk dan kategori memiliki semua 4 operasi.
- UI mobile/desktop: Bootstrap + CSS media queries.
- Repository GitHub: commit folder ini bersama praktikum lain (atau repository terpisah).
- README: file ini. Video demo maksimal 3 menit harus direkam setelah menjalankan dan menguji aplikasi.

Contoh urutan demo: 0:00–0:20 dashboard dan teknologi; 0:20–1:00 CRUD kategori/produk; 1:00–1:40 checkout dan histori; 1:40–2:10 pembelian/restock; 2:10–2:40 refresh, MongoDB Atlas dan tampilan mobile; 2:40–3:00 penutup.

## Perubahan dari project asli dan batasan
- Semua menu bisa diakses tanpa login. Gunakan untuk demo lokal, bukan deployment publik tanpa autentikasi dan otorisasi.
- Dashboard ringkasan ditambahkan; desain asli navbar gelap dan tabel/form Bootstrap dipertahankan secara konsep, bukan salinan piksel identik.
- Trigger MySQL diganti transaksi MongoDB; nilai uang dibatasi ke rupiah bilangan bulat. Menghapus histori **tidak** membatalkan transaksi atau mengembalikan stok, mengikuti alur penghapusan pada source PHP. Dashboard menjumlahkan histori yang masih tersimpan. Hindari menghapus transaksi nyata jika membutuhkan catatan audit.
- File SQL/dump data MySQL tidak tersedia dalam ZIP sumber. Tidak ada migrasi data lama; seed hanya contoh opsional. Tidak ada kredensial database yang dibundel.
