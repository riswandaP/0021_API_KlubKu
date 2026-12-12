const bcrypt = require('bcryptjs');
const db = require('./db');
const { fail, wajib } = require('./util');

const KOLOM = 'id, nama, email, role, angkatan, no_hp, status_aktif';

async function buatAnggota(body) {
  const d = wajib(body, ['nama', 'email', 'angkatan', 'no_hp']);
  const password = String(body.password ?? '');
  if (password.length < 8) fail(400, 'password minimal 8 karakter');
  const [r] = await db.query(
    'INSERT INTO users (nama, email, password_hash, angkatan, no_hp, status_aktif) VALUES (?,?,?,?,?,?)',
    [d.nama, d.email.toLowerCase(), await bcrypt.hash(password, 10), d.angkatan, d.no_hp, body.status_aktif ?? true]
  );
  const [[user]] = await db.query(`SELECT ${KOLOM} FROM users WHERE id = ?`, [r.insertId]);
  return user;
}

module.exports = { KOLOM, buatAnggota };
