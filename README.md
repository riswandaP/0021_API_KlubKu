# 0021_API_KlubKu

REST API KlubKu (Express.js + MySQL).

## Menjalankan
1. `npm install`
2. Impor `schema.sql` ke MySQL.
3. Salin `.env.example` menjadi `.env`, lalu isi.
4. `npm start`
5. Daftar lewat `POST /auth/register`, lalu jadikan Pengurus:
   `UPDATE users SET role='pengurus' WHERE email='emailmu';`

## Endpoint
| Endpoint | Metode | Akses |
|---|---|---|
| /auth/register, /auth/login, /auth/refresh | POST | Publik |
| /auth/logout, /auth/me | POST, GET | Login |
| /anggota | CRUD, ?q= | Pengurus |
| /sesi, /inventaris | GET ?q= (semua), POST/PUT/DELETE (Pengurus) | |
| /presensi | GET ?q=&sesi_id=&status=, POST (semua), PUT/DELETE (Pengurus) | |
| /pemakaian | CRUD, ?q= | Pengurus |
