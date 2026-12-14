// Menerapkan database/patch_bagian4.sql memakai koneksi dari .env (tanpa perlu psql).
const fs = require('fs');
const path = require('path');
const db = require('../config/db');

const jalankan = async () => {
    const sql = fs.readFileSync(path.join(__dirname, 'patch_bagian4.sql'), 'utf8');
    await db.query(sql);
    console.log('Migrasi selesai: patch_bagian4.sql');
};

jalankan()
    .catch((err) => {
        console.error('Migrasi gagal:', err.message);
        process.exitCode = 1;
    })
    .finally(() => db.pool.end());
