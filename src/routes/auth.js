const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../db');
const { auth } = require('../auth');
const { KOLOM, buatAnggota } = require('../users');
const { fail, wajib } = require('../util');

const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');
const accessToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '15m' });

router.post('/register', async (req, res) => {
  // status_aktif sengaja tidak diambil dari input pendaftar
  res.status(201).json(await buatAnggota({ ...req.body, status_aktif: true }));
});

router.post('/login', async (req, res) => {
  const { email, password } = wajib(req.body, ['email', 'password']);
  const [[user]] = await db.query('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
  if (!user || !(await bcrypt.compare(String(req.body.password), user.password_hash)))
    fail(401, 'email atau password salah');
  if (!user.status_aktif) fail(401, 'Akun tidak aktif');
  const refresh = crypto.randomBytes(40).toString('hex');
  await db.query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expired_at) VALUES (?,?, NOW() + INTERVAL 7 DAY)',
    [user.id, hash(refresh)]
  );
  res.json({ access_token: accessToken(user.id), refresh_token: refresh, role: user.role });
});

router.post('/refresh', async (req, res) => {
  const { refresh_token } = wajib(req.body, ['refresh_token']);
  const [[row]] = await db.query(
    `SELECT u.id FROM refresh_tokens r JOIN users u ON u.id = r.user_id
     WHERE r.token_hash = ? AND r.revoked = FALSE AND r.expired_at > NOW() AND u.status_aktif = TRUE`,
    [hash(refresh_token)]
  );
  if (!row) fail(401, 'Refresh token tidak valid');
  res.json({ access_token: accessToken(row.id) });
});

router.post('/logout', auth, async (req, res) => {
  const { refresh_token } = wajib(req.body, ['refresh_token']);
  await db.query('UPDATE refresh_tokens SET revoked = TRUE WHERE token_hash = ? AND user_id = ?',
    [hash(refresh_token), req.user.id]);
  res.json({ message: 'Logout berhasil' });
});

router.get('/me', auth, async (req, res) => {
  const [[user]] = await db.query(`SELECT ${KOLOM} FROM users WHERE id = ?`, [req.user.id]);
  res.json(user);
});

module.exports = router;
