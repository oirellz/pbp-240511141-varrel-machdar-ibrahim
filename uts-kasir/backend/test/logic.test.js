const { test } = require('node:test');
const assert = require('node:assert/strict');
const { integer, id, cart, checkout, text } = require('../logic');
const key = '507f1f77bcf86cd799439011';
test('validasi bilangan bulat rupiah dan stok', () => { assert.equal(integer('12000','Harga'),12000); for(const value of ['',null,-1,1.5,Infinity,true,{}]) assert.throws(()=>integer(value,'Harga')); });
test('validasi ID dan teks', () => { assert.equal(id(key),key); assert.throws(()=>id('abc')); assert.equal(text('  Roti  ','Nama'),'Roti'); assert.throws(()=>text(' ','Nama')); });
test('produk sama digabung dan jumlah tidak boleh nol', () => { assert.deepEqual(cart([{id_produk:key,jumlah:2},{id_produk:key,jumlah:3}]),[{id_produk:key,jumlah:5}]); assert.throws(()=>cart([])); assert.throws(()=>cart([{id_produk:key,jumlah:0}])); });
test('total dan kembalian benar, pembayaran kurang ditolak', () => { assert.deepEqual(checkout([{subtotal:8000},{subtotal:3500}],20000),{total_harga:11500,uang_bayar:20000,uang_kembali:8500}); assert.throws(()=>checkout([{subtotal:8000}],7000)); });
