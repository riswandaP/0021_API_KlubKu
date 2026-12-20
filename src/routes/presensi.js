const router = require('express').Router();
const db = require('../db');
const { pengurus } = require('../auth');
const { fail, bulat, like } = require('../util');

const SELECT = `SELECT p.id, p.sesi_id, p.user_id, u.nama, s.judul, p.status, p.keterangan,
  DATE_FORMAT(p.waktu_checkin, '%Y-%m-%dT%H:%i:%s') AS waktu_checkin
  FROM presensi p JOIN users u ON u.id = p.user_id JOIN sesi_latihan s ON s.id = p.sesi_id`;

const cari = async (id, user) => {
  const [[p]] = await db.query(`${SELECT} WHERE p.id = ?`, [id]);
  if (!p) fail(404, 'Presensi tidak ditemukan');
  if (user.role !== 'pengurus' && p.user_id !== user.id) fail(403, 'Bukan presensi milikmu');
  return p;
};

router.get('/', async (req, res) => {
  const q = like(req.query.q);
  const where = ['(u.nama LIKE ? OR s.judul LIKE ? OR p.status LIKE ?)'];
  const args = [q, q, q];
  if (req.user.role !== 'pengurus') { where.push('p.user_id = ?'); args.push(req.user.id); }
  if (req.query.sesi_id) { where.push('p.sesi_id = ?'); args.push(req.query.sesi_id); }
  if (req.query.status) { where.push('p.status = ?'); args.push(req.query.status); }
  const [rows] = await db.query(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY s.tanggal DESC, u.nama`, args);
  res.json(rows);
});
router.get('/:id', async (req, res) => res.json(await cari(req.params.id, req.user)));

router.post('/', async (req, res) => {
  const admin = req.user.role === 'pengurus';
  const { sesi_id, status, keterangan = null } = req.body ?? {};
  bulat(sesi_id, 'sesi_id', 1);
  const userId = admin ? bulat(req.body.user_id, 'user_id', 1) : req.user.id;
  if (!(admin ? ['hadir', 'izin', 'alpa'] : ['hadir', 'izin']).includes(status)) fail(400, 'status tidak valid');
  const [[sesi]] = await db.query('SELECT tanggal = CURDATE() AS hari_ini FROM sesi_latihan WHERE id = ?', [sesi_id]);
  if (!sesi) fail(404, 'Sesi tidak ditemukan');
  if (!admin && !sesi.hari_ini) fail(400, 'Check-in hanya bisa pada tanggal sesi');
  const [[anggota]] = await db.query("SELECT id FROM users WHERE id = ? AND role = 'anggota'", [userId]);
  if (!anggota) fail(404, 'Anggota tidak ditemukan');
  const [r] = await db.query(
    `INSERT INTO presensi (sesi_id, user_id, status, keterangan, waktu_checkin)
     VALUES (?,?,?,?, IF(? = 'alpa', NULL, NOW()))`, [sesi_id, userId, status, keterangan, status]);
  res.status(201).json(await cari(r.insertId, req.user));
});

router.put('/:id', pengurus, async (req, res) => {
  const lama = await cari(req.params.id, req.user);
  const { status, keterangan = null } = req.body ?? {};
  if (!['hadir', 'izin', 'alpa'].includes(status)) fail(400, 'status tidak valid');
  await db.query(
    `UPDATE presensi SET status=?, keterangan=?,
     waktu_checkin = IF(? = 'alpa', NULL, COALESCE(waktu_checkin, NOW())) WHERE id=?`,
    [status, keterangan, status, lama.id]);
  res.json(await cari(lama.id, req.user));
});
router.delete('/:id', pengurus, async (req, res) => {
  const { id } = await cari(req.params.id, req.user);
  await db.query('DELETE FROM presensi WHERE id = ?', [id]);
  res.json({ message: 'Presensi dihapus' });
});

module.exports = router;