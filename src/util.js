class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };

// Ambil field teks wajib, tolak jika kosong
function wajib(body, fields) {
  const out = {};
  for (const f of fields) {
    const v = String(body?.[f] ?? '').trim();
    if (!v) fail(400, `${f} wajib diisi`);
    out[f] = v;
  }
  return out;
}
const bulat = (v, nama, min = 0) => {
  if (!Number.isInteger(v) || v < min) fail(400, `${nama} harus bilangan bulat minimal ${min}`);
  return v;
};
const like = (q) => `%${String(q ?? '').trim()}%`;

module.exports = { fail, wajib, bulat, like };
