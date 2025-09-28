// Thin wrapper around the TFHE WASM JS binding. Adjust serialize/deserialize helpers
// according to the actual version of `@zama-fhe/tfhe-js` you use.

export async function loadTfhe() {
  const tfhe = await import('@zama-fhe/tfhe-js');
  if (tfhe && tfhe.init) await tfhe.init();
  return tfhe;
}

// NOTE: These helpers assume the library exposes serialization helpers. If not,
// replace with the correct API (e.g. to_bytes / from_bytes, to_json / from_json, ...)
export function serializeCiphertext(tfhe, ct) {
  if (tfhe && tfhe.serialize_ciphertext) return tfhe.serialize_ciphertext(ct);
  if (ct && ct.toBytes) return Array.from(ct.toBytes());
  throw new Error('serializeCiphertext: please adapt to your tfhe-js version');
}

export function deserializeCiphertext(tfhe, bytes) {
  if (tfhe && tfhe.deserialize_ciphertext) return tfhe.deserialize_ciphertext(bytes);
  if (tfhe && tfhe.Ciphertext && typeof tfhe.Ciphertext.fromBytes === 'function') {
    return tfhe.Ciphertext.fromBytes(Uint8Array.from(bytes));
  }
  throw new Error('deserializeCiphertext: please adapt to your tfhe-js version');
}
