import test from 'node:test';
import assert from 'node:assert/strict';
import { purchaseDraft } from './purchaseForm.js';

const suppliers = [{ _id:'s', aktif:true }, { _id:'old', aktif:false }];
const products = [{ _id:'p' }, { _id:'q' }];
const row = { key:1, id_produk:'p', jumlah:'2', harga_beli_satuan:'0' };
const draft = (rows, supplier = 's') => purchaseDraft(supplier, rows, suppliers, products);

test('serializes multi-product orders with numeric amounts and no UI keys', () => {
  assert.deepEqual(draft([row,{...row,id_produk:'q',harga_beli_satuan:'500'}]), { id_supplier:'s',items:[
    { id_produk:'p',jumlah:2,harga_beli_satuan:0 }, { id_produk:'q',jumlah:2,harga_beli_satuan:500 }
  ] });
});
test('rejects inactive suppliers, missing products and duplicate lines', () => {
  assert.throws(() => draft([row],'old'), /supplier aktif/);
  assert.throws(() => draft([{...row,id_produk:'missing'}]), /Pilih produk/);
  assert.throws(() => draft([row,row]), /dua kali/);
});
test('rejects blank prices, fractional quantities and unsafe totals', () => {
  assert.throws(() => draft([{...row,harga_beli_satuan:''}]), /Harga beli/);
  assert.throws(() => draft([{...row,jumlah:'1.5'}]), /Jumlah/);
  assert.throws(() => draft([{...row,harga_beli_satuan:Number.MAX_SAFE_INTEGER}]), /Total/);
});
