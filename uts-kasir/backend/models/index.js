const mongoose = require('mongoose');
const { Schema } = mongoose;
const ref = model => ({ type: Schema.Types.ObjectId, ref: model, required: true });
const integer = (min = 0) => ({ type: Number, required: true, min, validate: Number.isSafeInteger });
const text = { type: String, required: true, trim: true, maxlength: 120 };
const kategoriSchema = new Schema({ nama_kategori: { ...text, unique: true } }, { timestamps: true });
const produkSchema = new Schema({
  nama_produk: text, id_kategori: ref('Kategori'), harga_beli: integer(), harga_jual: integer(), stok: integer(),
}, { timestamps: true });
const optionalText = { type: String, trim: true, maxlength: 120, default: '' };
const supplierSchema = new Schema({
  kode_supplier: { ...text, uppercase: true, unique: true }, nama_supplier: text,
  telepon: optionalText, alamat: optionalText, nama_kontak: optionalText, aktif: { type: Boolean, required: true, default: true },
}, { timestamps: true });
const detailSchema = new Schema({ id_produk: ref('Produk'), nama_produk: text, jumlah: integer(1), harga_jual: integer(), harga_beli: { ...integer(), required: false }, subtotal: integer() }, { _id: false });
const penjualanSchema = new Schema({
  nomor_transaksi: { type: String, unique: true, sparse: true, trim: true, maxlength: 40 },
  items: { type: [detailSchema], validate: v => v.length > 0 }, total_harga: integer(), uang_bayar: integer(), uang_kembali: integer(),
}, { timestamps: true });
const purchaseLine = new Schema({ id_produk: ref('Produk'), nama_produk: text, jumlah: integer(1), harga_beli_satuan: integer(), subtotal: integer() }, { _id: false });
const pembelianSchema = new Schema({
  id_supplier: { ...ref('Supplier'), index: true }, nama_supp: text,
  items: { type: [purchaseLine], validate: v => v.length > 0 }, total_biaya: integer(),
  // Kolom lama tetap tersedia untuk membaca histori sebelum integrasi supplier.
  id_produk: Schema.Types.ObjectId, nama_produk: String, jumlah: Number, harga_beli_satuan: Number,
}, { timestamps: true });
module.exports = {
  Supplier: mongoose.model('Supplier', supplierSchema),
  Kategori: mongoose.model('Kategori', kategoriSchema), Produk: mongoose.model('Produk', produkSchema),
  Penjualan: mongoose.model('Penjualan', penjualanSchema), Pembelian: mongoose.model('Pembelian', pembelianSchema),
};
