require('dotenv').config();
const mongoose = require('mongoose');
const { Kategori, Produk } = require('./models');
async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([Kategori.init(), Produk.init()]);
  for (const [nama_kategori, products] of [['Minuman', [['Air Mineral', 2500, 4000, 30], ['Teh Botol', 4000, 6000, 20]]], ['Makanan', [['Mi Instan', 2500, 3500, 25], ['Roti Cokelat', 4000, 6000, 15]]], ['Kebutuhan Harian', [['Sabun Mandi', 3500, 5000, 10]]]]) {
    const k = await Kategori.findOneAndUpdate({ nama_kategori }, { $setOnInsert: { nama_kategori } }, { upsert: true, new: true });
    for (const [nama_produk, harga_beli, harga_jual, stok] of products) {
      if (!await Produk.exists({ nama_produk, id_kategori: k._id })) await Produk.create({ nama_produk, harga_beli, harga_jual, stok, id_kategori: k._id });
    }
  }
  console.log('Data contoh siap. Data lama tidak ditimpa.');
}
seed().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
