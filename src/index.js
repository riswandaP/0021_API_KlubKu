require('dotenv').config();
const express = require('express');
const { auth } = require('./auth');

const app = express();
app.use(express.json());
app.use('/auth', require('./routes/auth'));
for (const nama of ['anggota', 'sesi', 'presensi', 'inventaris', 'pemakaian'])
  app.use(`/${nama}`, auth, require(`./routes/${nama}`));

app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan' }));
app.use((err, req, res, next) => {
  const db = {
    ER_DUP_ENTRY: [409, 'Data sudah ada (email atau presensi ganda)'],
    ER_ROW_IS_REFERENCED_2: [409, 'Data masih dipakai, tidak dapat dihapus'],
    ER_NO_REFERENCED_ROW_2: [400, 'Data terkait tidak ditemukan'],
    ER_TRUNCATED_WRONG_VALUE: [400, 'Format data tidak valid'],
  }[err.code];
  const [status, message] = db || [err.status || 500, err.status ? err.message : 'Terjadi kesalahan server'];
  if (status === 500) console.error(err);
  res.status(status).json({ message });
});

app.listen(process.env.PORT || 3000, () => console.log('API KlubKu berjalan'));
