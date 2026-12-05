CREATE DATABASE IF NOT EXISTS klubku;
USE klubku;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('pengurus','anggota') NOT NULL DEFAULT 'anggota',
  angkatan VARCHAR(10) NOT NULL,
  no_hp VARCHAR(20) NOT NULL,
  status_aktif BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE refresh_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expired_at DATETIME NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE sesi_latihan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  judul VARCHAR(150) NOT NULL,
  tanggal DATE NOT NULL,
  jam_mulai TIME NOT NULL,
  jam_selesai TIME NOT NULL,
  lokasi VARCHAR(150) NOT NULL,
  catatan TEXT,
  dibuat_oleh INT NOT NULL,
  FOREIGN KEY (dibuat_oleh) REFERENCES users(id)
);
CREATE TABLE presensi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesi_id INT NOT NULL,
  user_id INT NOT NULL,
  status ENUM('hadir','izin','alpa') NOT NULL,
  waktu_checkin DATETIME NULL,
  keterangan TEXT,
  UNIQUE (sesi_id, user_id),
  FOREIGN KEY (sesi_id) REFERENCES sesi_latihan(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE TABLE inventaris (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  kategori VARCHAR(50) NOT NULL,
  jenis ENUM('habis_pakai','tidak_habis_pakai') NOT NULL,
  stok INT UNSIGNED NOT NULL,
  jumlah_rusak INT UNSIGNED NOT NULL DEFAULT 0,
  keterangan TEXT
);
CREATE TABLE pemakaian_inventaris (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesi_id INT NOT NULL,
  inventaris_id INT NOT NULL,
  jumlah INT UNSIGNED NOT NULL,
  catatan TEXT,
  FOREIGN KEY (sesi_id) REFERENCES sesi_latihan(id),
  FOREIGN KEY (inventaris_id) REFERENCES inventaris(id)
);
