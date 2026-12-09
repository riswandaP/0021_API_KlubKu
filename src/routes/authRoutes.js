const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const { verifyAccessToken } = require("../middleware/authMiddleware");

const router = express.Router();

function signAccessToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: "15m" }
  );
}

function signRefreshToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: "7d" }
  );
}

router.post("/register", async (req, res) => {
  const { nama, email, password } = req.body;
  const hash = await bcrypt.hash(password, 10);
  const [result] = await pool.execute(
    "INSERT INTO users (nama, email, password_hash, role) VALUES (?, ?, ?, 'Anggota')",
    [nama, email, hash]
  );
  res.status(201).json({ id: result.insertId, role: "Anggota" });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const [rows] = await pool.execute("SELECT * FROM users WHERE email = ?", [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ message: "Email atau password salah" });
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await pool.execute(
    "INSERT INTO refresh_tokens (user_id, token) VALUES (?, ?)",
    [user.id, refreshToken]
  );
  res.json({ accessToken, refreshToken, role: user.role });
});

router.post("/refresh", async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ message: "Refresh token wajib" });

  const [rows] = await pool.execute(
    "SELECT * FROM refresh_tokens WHERE token = ? AND revoked = 0",
    [refreshToken]
  );
  if (!rows.length) return res.status(401).json({ message: "Refresh token tidak aktif" });

  const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  const accessToken = signAccessToken({ id: payload.id, role: payload.role });
  res.json({ accessToken });
});

router.post("/logout", verifyAccessToken, async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    await pool.execute(
      "UPDATE refresh_tokens SET revoked = 1 WHERE token = ? AND user_id = ?",
      [refreshToken, req.user.id]
    );
  }
  res.json({ message: "Logout berhasil" });
});

router.get("/me", verifyAccessToken, async (req, res) => {
  const [rows] = await pool.execute(
    "SELECT id, nama, email, role FROM users WHERE id = ?",
    [req.user.id]
  );
  res.json(rows[0] || null);
});

module.exports = router;
