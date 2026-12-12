const mysql = require('mysql2/promise');

module.exports = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dateStrings: true,
  // BOOLEAN MySQL dikirim sebagai true/false agar terbaca Gson di Android
  typeCast: (field, next) =>
    field.type === 'TINY' && field.length === 1 ? field.string() === '1' : next(),
});
