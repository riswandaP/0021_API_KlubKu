const router = require('express').Router();
const db = require('../db');
const { pengurus } = require('../auth');
const { fail, wajib, bulat, like } = require('../util');

const cari = async (id) => {
  const [[i]] = await db.query('SELECT * FROM inventaris WHERE id = ?', [id]);
  return i || fail(404, 'Inventaris tidak ditemukan');
};

function validasi(body) {
  const d = wajib(body, ['nama', 'kategori', 'jenis']);
  if (!['habis_pakai', 'tidak_habis_pakai'].includes(d.jenis)) fail(400, 'jenis tidak valid');
  return [d.nama, d.kategori, d.jenis, bulat(body.stok, 'stok'),
    bulat(body.jumlah_rusak, 'jumlah_rusak'), body.keterangan ?? null];
}

router.get('/', async (req, res) => {
  const q = like(req.query.q);
  const [rows] = await db.query('SELECT * FROM inventaris WHERE nama LIKE ? OR kategori LIKE ? ORDER BY nama', [q, q]);
  res.json(rows);
});
router.get('/:id', async (req, res) => res.json(await cari(req.params.id)));

router.post('/', pengurus, async (req, res) => {
  const [r] = await db.query(
    'INSERT INTO inventaris (nama, kategori, jenis, stok, jumlah_rusak, keterangan) VALUES (?,?,?,?,?,?)',
    validasi(req.body));
  res.status(201).json(await cari(r.insertId));
});
router.put('/:id', pengurus, async (req, res) => {
  const lama = await cari(req.params.id);
  const data = validasi(req.body);
  if (req.body.jenis !== lama.jenis) {
    const [[p]] = await db.query('SELECT id FROM pemakaian_inventaris WHERE inventaris_id = ? LIMIT 1', [lama.id]);
    if (p) fail(409, 'Jenis tidak dapat diubah karena sudah ada pemakaian');
  }
  await db.query('UPDATE inventaris SET nama=?, kategori=?, jenis=?, stok=?, jumlah_rusak=?, keterangan=? WHERE id=?',
    [...data, lama.id]);
  res.json(await cari(lama.id));
});
router.delete('/:id', pengurus, async (req, res) => {
  const { id } = await cari(req.params.id);
  await db.query('DELETE FROM inventaris WHERE id = ?', [id]);
  res.json({ message: 'Inventaris dihapus' });
});

module.exports = router;
