require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const routes = require('./routes');
const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));
app.get('/api/health', (_, res) => res.json({ sukses: true, pesan: 'API Toko App aktif' }));
app.use('/api', require('./routes/dashboard').router);
app.use('/api', routes);
app.use((_, res) => res.status(404).json({ sukses: false, pesan: 'Endpoint tidak ditemukan.' }));
app.use((err, req, res, next) => {
  let status = err.status || 500, pesan = err.message;
  if (err.code === 11000) { status = 409; pesan = 'Data dengan nama tersebut sudah ada.'; }
  else if (['ValidationError', 'CastError'].includes(err.name)) status = 400;
  if (status >= 500) { console.error(err); pesan = 'Kesalahan server. Periksa terminal backend dan koneksi MongoDB.'; }
  res.status(status).json({ sukses: false, pesan });
});
async function start() {
  if (!process.env.MONGODB_URI) throw new Error('Isi MONGODB_URI pada file backend/.env.');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  // Membuat collection/index sebelum transaksi pertama.
  await Promise.all(Object.values(require('./models')).map(Model => Model.init()));
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`MongoDB terhubung. API: http://localhost:${port}/api`));
}
start().catch(err => { console.error('Gagal menjalankan server:', err.message); process.exit(1); });
