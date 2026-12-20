const router = require('express').Router();
const db = require('../db');
const { pengurus } = require('../auth');
const { fail, wajib, like } = require('../util');

const cari = async (id) => {
  const [[s]] = await db.query('SELECT * FROM sesi_latihan WHERE id = ?', [id]);
  return s || fail(404, 'Sesi tidak ditemukan');
};

function validasi(body) {
  const d = wajib(body, ['judul', 'tanggal', 'jam_mulai', 'jam_selesai', 'lokasi']);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal)) fail(400, 'tanggal harus berformat yyyy-MM-dd');
  const jam = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
  if (!jam.test(d.jam_mulai) || !jam.test(d.jam_selesai)) fail(400, 'jam harus berformat HH:mm');
  if (d.jam_selesai.slice(0, 5) <= d.jam_mulai.slice(0, 5)) fail(400, 'jam_selesai harus setelah jam_mulai');
  return [d.judul, d.tanggal, d.jam_mulai, d.jam_selesai, d.lokasi, body.catatan ?? null];
}

router.get('/', async (req, res) => {
  const q = like(req.query.q);
  const [rows] = await db.query(
    `SELECT * FROM sesi_latihan WHERE judul LIKE ? OR lokasi LIKE ?
     OR DATE_FORMAT(tanggal, '%d-%m-%Y') LIKE ? ORDER BY tanggal, jam_mulai`, [q, q, q]);
  res.json(rows);
});
router.get('/:id', async (req, res) => res.json(await cari(req.params.id)));

router.post('/', pengurus, async (req, res) => {
  const [r] = await db.query(
    'INSERT INTO sesi_latihan (judul, tanggal, jam_mulai, jam_selesai, lokasi, catatan, dibuat_oleh) VALUES (?,?,?,?,?,?,?)',
    [...validasi(req.body), req.user.id]);
  res.status(201).json(await cari(r.insertId));
});
router.put('/:id', pengurus, async (req, res) => {
  const { id } = await cari(req.params.id);
  await db.query('UPDATE sesi_latihan SET judul=?, tanggal=?, jam_mulai=?, jam_selesai=?, lokasi=?, catatan=? WHERE id=?',
    [...validasi(req.body), id]);
  res.json(await cari(id));
});
router.delete('/:id', pengurus, async (req, res) => {
  const { id } = await cari(req.params.id);
  await db.query('DELETE FROM sesi_latihan WHERE id = ?', [id]);
  res.json({ message: 'Sesi dihapus' });
});

module.exports = router;
