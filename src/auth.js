const jwt = require('jsonwebtoken');
const db = require('./db');
const { fail } = require('./util');

async function auth(req, res, next) {
  let payload;
  try {
    payload = jwt.verify((req.headers.authorization || '').replace(/^Bearer /, ''), process.env.JWT_SECRET);
  } catch {
    fail(401, 'Token tidak valid atau kedaluwarsa');
  }
  const [[user]] = await db.query('SELECT id, role, status_aktif FROM users WHERE id = ?', [payload.id]);
  if (!user || !user.status_aktif) fail(401, 'Akun tidak aktif');
  req.user = user;
  next();
}

function pengurus(req, res, next) {
  if (req.user.role !== 'pengurus') fail(403, 'Hanya untuk Pengurus');
  next();
}

module.exports = { auth, pengurus };
