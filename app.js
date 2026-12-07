require("dotenv").config();
const express = require("express");
const path = require("path");
const { pool, siapkanTabel } = require("./db");
const versi = require("./package.json").version;

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// ===== Data yang dipakai di semua halaman =====
const DAFTAR_PRODI = ["Teknik Informatika", "Sistem Informasi", "Bisnis Digital", "Manajemen Informatika", "Teknik Komputer"];
app.locals.namaApp = process.env.APP_NAME || "Data Mahasiswa";
app.locals.versi = versi;
app.locals.lingkungan = process.env.RAILWAY_ENVIRONMENT_NAME ? "Railway (" + process.env.RAILWAY_ENVIRONMENT_NAME + ")" : "Lokal";
app.locals.inisial = (nama) => {
  let kata = nama.replace(/\./g, "").split(" ").filter(Boolean);
  if (kata.length > 1 && kata[0].toLowerCase() === "muh") kata.shift();
  return ((kata[0] || "")[0] || "").toUpperCase() + ((kata[1] || "")[0] || "").toUpperCase();
};
app.locals.warna = (teks) => {
  let h = 0;
  for (const c of teks.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 5;
};

const PESAN = {
  tambah: "Data mahasiswa berhasil ditambahkan.",
  ubah: "Data mahasiswa berhasil diperbarui.",
  hapus: "Data mahasiswa berhasil dihapus.",
};

// ===== Log setiap permintaan (terlihat di Railway > Logs) =====
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ===== TAMPILKAN DATA + CARI BERDASARKAN NIM (fitur baru v1.1.0) =====
app.get("/", async (req, res, next) => {
  try {
    const cariNim = (req.query.nim || "").trim();
    let rows;
    if (cariNim) {
      [rows] = await pool.query("SELECT * FROM mahasiswa WHERE nim LIKE ? ORDER BY nim", [`%${cariNim}%`]);
      console.log(`[CARI] NIM "${cariNim}" -> ${rows.length} hasil`);
    } else {
      [rows] = await pool.query("SELECT * FROM mahasiswa ORDER BY nim");
    }
    const [[{ total }]] = await pool.query("SELECT COUNT(*) AS total FROM mahasiswa");
    const [[{ jumlahProdi }]] = await pool.query("SELECT COUNT(DISTINCT prodi) AS jumlahProdi FROM mahasiswa");
    res.render("index", {
      judul: "Daftar Mahasiswa",
      menu: "data",
      rows,
      total,
      jumlahProdi,
      cariNim,
      info: PESAN[req.query.pesan] || null,
    });
  } catch (err) {
    next(err);
  }
});

// ===== TAMBAH DATA =====
app.get("/tambah", (req, res) => {
  res.render("form", { judul: "Tambah Mahasiswa", menu: "tambah", data: {}, modeEdit: false, error: null, daftarProdi: DAFTAR_PRODI });
});

app.post("/tambah", async (req, res, next) => {
  const { nim, nama, prodi, semester, email } = req.body;
  try {
    await pool.query("INSERT INTO mahasiswa (nim, nama, prodi, semester, email) VALUES (?, ?, ?, ?, ?)", [nim, nama, prodi, semester, email]);
    console.log(`[DATA] Tambah mahasiswa ${nim}`);
    res.redirect("/?pesan=tambah");
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.render("form", { judul: "Tambah Mahasiswa", menu: "tambah", data: req.body, modeEdit: false, error: `NIM ${nim} sudah terdaftar.`, daftarProdi: DAFTAR_PRODI });
    }
    next(err);
  }
});

// ===== UBAH DATA =====
app.get("/edit/:nim", async (req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT * FROM mahasiswa WHERE nim = ?", [req.params.nim]);
    if (rows.length === 0) return res.redirect("/");
    res.render("form", { judul: "Ubah Mahasiswa", menu: "data", data: rows[0], modeEdit: true, error: null, daftarProdi: DAFTAR_PRODI });
  } catch (err) {
    next(err);
  }
});

app.post("/edit/:nim", async (req, res, next) => {
  const { nama, prodi, semester, email } = req.body;
  try {
    await pool.query("UPDATE mahasiswa SET nama = ?, prodi = ?, semester = ?, email = ? WHERE nim = ?", [nama, prodi, semester, email, req.params.nim]);
    console.log(`[DATA] Ubah mahasiswa ${req.params.nim}`);
    res.redirect("/?pesan=ubah");
  } catch (err) {
    next(err);
  }
});

// ===== HAPUS DATA =====
app.post("/hapus/:nim", async (req, res, next) => {
  try {
    await pool.query("DELETE FROM mahasiswa WHERE nim = ?", [req.params.nim]);
    console.log(`[DATA] Hapus mahasiswa ${req.params.nim}`);
    res.redirect("/?pesan=hapus");
  } catch (err) {
    next(err);
  }
});

// ===== Penanganan error (pesan lengkap ditulis ke log) =====
app.use((err, req, res, next) => {
  console.error("[ERROR]", err);
  res.status(500).send(`
    <div style="font-family:sans-serif;max-width:560px;margin:60px auto;padding:24px;border-radius:14px;background:#fff0f3;color:#9f1239">
      <h2 style="margin-top:0">Terjadi kesalahan</h2>
      <p>${err.code || err.message}</p>
      <p style="color:#6b7489">Cek log aplikasi untuk detailnya.</p>
      <a href="/">Kembali</a>
    </div>`);
});

// ===== Jalankan server =====
siapkanTabel()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[SERVER] ${app.locals.namaApp} v${versi} berjalan di port ${PORT} (${app.locals.lingkungan})`);
    });
  })
  .catch((err) => {
    console.error("[ERROR] Gagal terhubung ke database:", err.message);
    process.exit(1);
  });
