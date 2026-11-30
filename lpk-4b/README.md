# LKP 4B — Integrasi API dengan MongoDB Atlas
API CRUD Express dan Mongoose. Data disimpan permanen pada database pbp_db.

## Setup
1. Buat cluster Atlas M0, database user, dan izinkan IP komputer pada Network Access.
2. Salin URI driver Node.js ke `.env`, isi kredensial dan nama database pbp_db. Jangan commit `.env`.
3. Jalankan `npm install` lalu `npm run dev`. Hentikan server 4A dahulu.

## Endpoint
| Method | Path | Status sukses |
|---|---|---|
| GET | /api/items | 200 |
| GET | /api/items/:id | 200 |
| POST | /api/items | 201 |
| PUT | /api/items/:id | 200 |
| DELETE | /api/items/:id | 200 |

POST JSON: {"nama":"Laptop","harga":8000000,"kategori":"elektronik"}. PUT JSON: {"harga":7500000}. ID menggunakan _id MongoDB. Status 400 untuk input tidak valid, 404 untuk item tidak ditemukan.

## Pengujian
Import koleksi Postman, jalankan POST dahulu agar item_id terisi otomatis, lalu GET semua, GET ID, PUT dan DELETE. Ambil screenshot setiap request. Sebelum DELETE, restart server dan ulangi GET untuk membuktikan persistensi; ambil screenshot collection items di Atlas saat masih berisi data. Simpan screenshot di hasil/.
