# Aplikasi Data Mahasiswa (Node.js + MySQL)

Latihan PaaS: aplikasi pengelolaan data mahasiswa (NIM, nama, program studi, semester, email).

## Jalankan di lokal
1. Buat database `db_mahasiswa_node` di phpMyAdmin Laragon
2. `npm install`
3. `npm start` lalu buka http://localhost:3000

## Deploy (Railway)
- Variabel lingkungan: `DATABASE_URL = ${{MySQL.MYSQL_URL}}`, `APP_NAME`
- Tabel dibuat otomatis saat aplikasi pertama kali jalan.
