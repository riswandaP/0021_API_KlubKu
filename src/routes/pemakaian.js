const router = require('express').Router();
const db = require('../db');
const { pengurus } = require('../auth');
const { fail, bulat, like } = require('../util');

router.use(pengurus);

const SELECT = `SELECT p.*, i.nama AS nama_inventaris, s.judul AS judul_sesi
  FROM pemakaian_inventaris p JOIN inventaris i ON i.id = p.inventaris_id
  JOIN sesi_latihan s ON s.id = p.sesi_id`;

const cari = async (id) => {
  const [[p]] = await db.query(`${SELECT} WHERE p.id = ?`, [id]);
  return p || fail(404, 'Pemakaian tidak ditemukan');
};

async function transaksi(kerja) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const hasil = await kerja(conn);
    await conn.commit();
    return hasil;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

async function kunci(conn, id) {
  const [[p]] = await conn.query('SELECT * FROM pemakaian_inventaris WHERE id = ? FOR UPDATE', [id]);
  return p || fail(404, 'Pemakaian tidak ditemukan');
}
const kembalikan = (conn, p) =>
  conn.query('UPDATE inventaris SET stok = stok + ? WHERE id = ?', [p.jumlah, p.inventaris_id]);

async function kurangi(conn, { sesi_id, inventaris_id, jumlah }) {
  bulat(sesi_id, 'sesi_id', 1);
  bulat(inventaris_id, 'inventaris_id', 1);
  bulat(jumlah, 'jumlah', 1);
  const [[i]] = await conn.query('SELECT jenis, stok FROM inventaris WHERE id = ? FOR UPDATE', [inventaris_id]);
  if (!i) fail(404, 'Inventaris tidak ditemukan');
  if (i.jenis !== 'habis_pakai') fail(400, 'Hanya barang habis pakai yang bisa dicatat');
  if (jumlah > i.stok) fail(400, 'Stok tidak mencukupi');
  await conn.query('UPDATE inventaris SET stok = stok - ? WHERE id = ?', [jumlah, inventaris_id]);
}

router.get('/', async (req, res) => {
  const q = like(req.query.q);
  const [rows] = await db.query(`${SELECT} WHERE i.nama LIKE ? OR s.judul LIKE ? ORDER BY p.id DESC`, [q, q]);
  res.json(rows);
});
router.get('/:id', async (req, res) => res.json(await cari(req.params.id)));

router.post('/', async (req, res) => {
  const b = req.body ?? {};
  const id = await transaksi(async (conn) => {
    await kurangi(conn, b);
    const [r] = await conn.query('INSERT INTO pemakaian_inventaris (sesi_id, inventaris_id, jumlah, catatan) VALUES (?,?,?,?)',
      [b.sesi_id, b.inventaris_id, b.jumlah, b.catatan ?? null]);
    return r.insertId;
  });
  res.status(201).json(await cari(id));
});
router.put('/:id', async (req, res) => {
  const b = req.body ?? {};
  await transaksi(async (conn) => {
    await kembalikan(conn, await kunci(conn, req.params.id));
    await kurangi(conn, b); // jika gagal, pengembalian stok ikut di-rollback
    await conn.query('UPDATE pemakaian_inventaris SET sesi_id=?, inventaris_id=?, jumlah=?, catatan=? WHERE id=?',
      [b.sesi_id, b.inventaris_id, b.jumlah, b.catatan ?? null, req.params.id]);
  });
  res.json(await cari(req.params.id));
});
router.delete('/:id', async (req, res) => {
  await transaksi(async (conn) => {
    await kembalikan(conn, await kunci(conn, req.params.id));
    await conn.query('DELETE FROM pemakaian_inventaris WHERE id = ?', [req.params.id]);
  });
  res.json({ message: 'Pemakaian dihapus' });
});

module.exports = router;
