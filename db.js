// Koneksi database diambil dari VARIABEL LINGKUNGAN (environment variable).
// - Di laptop: dibaca dari file .env (Laragon)
// - Di Railway: diisi lewat tab Variables (DATABASE_URL)
const mysql = require("mysql2/promise");

let pool;

if (process.env.DATABASE_URL) {
  // Railway: satu variabel berisi semua info, contoh mysql://user:pass@host:3306/railway
  pool = mysql.createPool(process.env.DATABASE_URL);
} else {
  // Lokal (Laragon)
  pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "db_mahasiswa_node",
    waitForConnections: true,
    connectionLimit: 5,
  });
}

// Buat tabel otomatis kalau belum ada (jadi di Railway tidak perlu import SQL)
async function siapkanTabel() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS mahasiswa (
      nim       VARCHAR(20)  NOT NULL PRIMARY KEY,
      nama      VARCHAR(100) NOT NULL,
      prodi     VARCHAR(100) NOT NULL,
      semester  TINYINT      NOT NULL,
      email     VARCHAR(100) NOT NULL,
      dibuat    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log("[DB] Tabel mahasiswa siap");
}

module.exports = { pool, siapkanTabel };
