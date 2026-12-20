export const maxLength = 120;
export const fields = [
  ['kode_supplier','Kode supplier',true], ['nama_supplier','Nama supplier',true],
  ['telepon','Telepon'], ['alamat','Alamat'], ['nama_kontak','Nama kontak']
];

export function supplierPayload(form) {
  const data = {};
  for (const [key,label,required] of fields) {
    const value = form[key];
    if (typeof value !== 'string' || value.trim().length > maxLength || (required && !value.trim())) {
      throw new Error(required ? `${label} wajib diisi (maks. ${maxLength} karakter).` : `${label} tidak valid (maks. ${maxLength} karakter).`);
    }
    data[key] = value.trim();
  }
  if (typeof form.aktif !== 'boolean') throw new Error('Status aktif harus boolean.');
  return { ...data, aktif:form.aktif };
}

export function searchSuppliers(suppliers, query) {
  const term = query.trim().toLowerCase();
  return term ? suppliers.filter(s => fields.some(([key]) => s[key]?.toLowerCase().includes(term))) : suppliers;
}
