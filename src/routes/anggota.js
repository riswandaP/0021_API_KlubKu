const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { pengurus } = require('../auth');
const { KOLOM, buatAnggota } = require('../users');
const { fail, wajib, like } = require('../util');

router.use(pengurus);

const cari = async (id) => {
  const [[u]] = await db.query(`SELECT ${KOLOM} FROM users WHERE id = ? AND role = 'anggota'`, [id]);
  return u || fail(404, 'Anggota tidak ditemukan');
};

router.get('/', async (req, res) => {
  const q = like(req.query.q);
  const [rows] = await db.query(
    `SELECT ${KOLOM} FROM users WHERE role = 'anggota' AND (nama LIKE ? OR angkatan LIKE ?) ORDER BY nama`, [q, q]);
  res.json(rows);
});
router.get('/:id', async (req, res) => res.json(await cari(req.params.id)));
router.post('/', async (req, res) => res.status(201).json(await buatAnggota(req.body)));

router.put('/:id', async (req, res) => {
  const lama = await cari(req.params.id);
  const d = wajib(req.body, ['nama', 'email', 'angkatan', 'no_hp']);
  if (req.body.password && String(req.body.password).length < 8) fail(400, 'password minimal 8 karakter');
  await db.query('UPDATE users SET nama=?, email=?, angkatan=?, no_hp=?, status_aktif=? WHERE id=?',
    [d.nama, d.email.toLowerCase(), d.angkatan, d.no_hp, req.body.status_aktif ?? lama.status_aktif, lama.id]);
  if (req.body.password) {
    await db.query('UPDATE users SET password_hash=? WHERE id=?',
      [await bcrypt.hash(String(req.body.password), 10), lama.id]);
  }
  res.json(await cari(lama.id));
});

router.delete('/:id', async (req, res) => {
  const u = await cari(req.params.id);
  await db.query('DELETE FROM users WHERE id = ?', [u.id]); // FK menolak jika masih dipakai
  res.json({ message: 'Anggota dihapus' });
});

module.exports = router;
