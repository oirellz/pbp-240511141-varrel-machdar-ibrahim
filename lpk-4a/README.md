# LKP 4A – RESTful API Sederhana dengan Express
API CRUD data barang menggunakan Express.js dan array in-memory. Data kembali ke kondisi awal ketika server direstart.

## Menjalankan
```bash
npm install
npm run dev
```
Base URL: http://localhost:3000

## Dokumentasi endpoint
| Method | Endpoint | Body JSON | Status sukses |
|---|---|---|---|
| GET | /api/items | - | 200 |
| GET | /api/items/1 | - | 200 |
| POST | /api/items | {"nama":"Keyboard","harga":300000} | 201 |
| PUT | /api/items/1 | {"harga":7500000} | 200 |
| DELETE | /api/items/2 | - | 200 |

POST tanpa nama atau harga menghasilkan 400. ID yang tidak ditemukan menghasilkan 404 pada GET, PUT, dan DELETE. Gunakan Content-Type: application/json untuk POST dan PUT.

## Pengujian
Import koleksi Postman yang disertakan, lalu jalankan lima request secara berurutan. Simpan screenshot masing-masing hasil di folder hasil/.
