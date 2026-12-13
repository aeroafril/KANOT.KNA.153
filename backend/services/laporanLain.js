const db = require('../config/db');
const { dekripsi, maskNik } = require('../utils/crypto');

// Laporan PDF/Excel untuk halaman di luar buku reportorium/registrasi.
// Tahun wajib, bulan opsional (kosong = setahun penuh).

const periode = (kolom, bulan, tahun) => {
    const nilai = [tahun];
    let sql = `EXTRACT(YEAR FROM ${kolom}) = $1`;
    if (bulan) {
        nilai.push(bulan);
        sql += ` AND EXTRACT(MONTH FROM ${kolom}) = $2`;
    }
    return { sql, nilai };
};

const jam = (nilai) => (nilai ? String(nilai).slice(0, 5) : null);

const ambilSurat = (jenis) => async ({ bulan, tahun }) => {
    const p = periode('tanggal_surat', bulan, tahun);
    const hasil = await db.query(
        `SELECT nomor_surat, tanggal_surat, pengirim_penerima, subjek, keterangan
         FROM log_surat
         WHERE dihapus_pada IS NULL AND jenis_surat = $${p.nilai.length + 1} AND ${p.sql}
         ORDER BY tanggal_surat, id_log_surat`,
        [...p.nilai, jenis]
    );
    return hasil.rows;
};

const kolomSurat = (pihak) => [
    { kunci: 'nomor_surat', judul: 'Nomor Surat', lebar: 16, tipe: 'teks' },
    { kunci: 'tanggal_surat', judul: 'Tanggal', lebar: 12, tipe: 'tanggal' },
    { kunci: 'pengirim_penerima', judul: pihak, lebar: 22, tipe: 'teks' },
    { kunci: 'subjek', judul: 'Perihal', lebar: 28, tipe: 'teks' },
    { kunci: 'keterangan', judul: 'Keterangan', lebar: 22, tipe: 'teks' }
];

const ambilKlapper = (tabel, tanggal, sifat, nomor) => async ({ bulan, tahun }) => {
    const p = periode(tanggal, bulan, tahun);
    const hasil = await db.query(
        `SELECT nama_penghadap, ${sifat} AS sifat, ${tanggal} AS tanggal, ${nomor} AS nomor
         FROM ${tabel} WHERE ${p.sql}
         ORDER BY nama_penghadap, ${tanggal}`,
        p.nilai
    );
    return hasil.rows;
};

const kolomKlapper = [
    { kunci: 'nama_penghadap', judul: 'Nama Penghadap', lebar: 28, tipe: 'teks' },
    { kunci: 'sifat', judul: 'Sifat', lebar: 24, tipe: 'teks' },
    { kunci: 'tanggal', judul: 'Tanggal', lebar: 12, tipe: 'tanggal' },
    { kunci: 'nomor', judul: 'Nomor', lebar: 12, tipe: 'teks' }
];

const LAPORAN_LAIN = {
    'buku-tamu': {
        nama: 'Buku Tamu Klien',
        tabel: 'buku_tamu',
        laporan: [
            { kunci: 'tanggal', judul: 'Tanggal', lebar: 12, tipe: 'tanggal' },
            { kunci: 'jam_masuk', judul: 'Jam Masuk', lebar: 8, tipe: 'teks' },
            { kunci: 'jam_keluar', judul: 'Jam Keluar', lebar: 8, tipe: 'teks' },
            { kunci: 'nama', judul: 'Nama Klien', lebar: 22, tipe: 'teks' },
            { kunci: 'nik', judul: 'NIK (tersamar)', lebar: 18, tipe: 'teks' },
            { kunci: 'tempat_lahir', judul: 'Tempat Lahir', lebar: 12, tipe: 'teks' },
            { kunci: 'tanggal_lahir', judul: 'Tanggal Lahir', lebar: 12, tipe: 'tanggal' },
            { kunci: 'pekerjaan', judul: 'Pekerjaan', lebar: 14, tipe: 'teks' },
            { kunci: 'tujuan', judul: 'Tujuan', lebar: 20, tipe: 'teks' },
            { kunci: 'kategori', judul: 'Kategori', lebar: 11, tipe: 'teks' },
            { kunci: 'status', judul: 'Status', lebar: 10, tipe: 'teks' }
        ],
        ambil: async ({ bulan, tahun }) => {
            const p = periode('tanggal', bulan, tahun);
            const hasil = await db.query(
                `SELECT tanggal, jam_masuk, jam_keluar, nama, nik, tempat_lahir, tanggal_lahir,
                        pekerjaan, tujuan, kategori, status
                 FROM buku_tamu WHERE dihapus_pada IS NULL AND ${p.sql}
                 ORDER BY tanggal, id_buku_tamu`,
                p.nilai
            );
            return hasil.rows.map((b) => ({
                ...b,
                jam_masuk: jam(b.jam_masuk),
                jam_keluar: jam(b.jam_keluar),
                nik: b.nik ? maskNik(dekripsi(b.nik)) : null
            }));
        }
    },
    'surat-masuk': {
        nama: 'Buku Daftar Surat Masuk',
        tabel: 'log_surat',
        laporan: kolomSurat('Asal Surat (Pengirim)'),
        ambil: ambilSurat('masuk')
    },
    'surat-keluar': {
        nama: 'Buku Daftar Surat Keluar',
        tabel: 'log_surat',
        laporan: kolomSurat('Tujuan Surat (Penerima)'),
        ambil: ambilSurat('keluar')
    },
    progres: {
        nama: 'Progres Pekerjaan',
        tabel: 'progres_pekerjaan',
        laporan: [
            { kunci: 'nama_client', judul: 'Nama Klien', lebar: 20, tipe: 'teks' },
            { kunci: 'jenis_layanan', judul: 'Jenis Layanan', lebar: 18, tipe: 'teks' },
            { kunci: 'tahap_saat_ini', judul: 'Tahap', lebar: 14, tipe: 'teks' },
            { kunci: 'persen', judul: 'Progres', lebar: 8, tipe: 'teks' },
            { kunci: 'status', judul: 'Status', lebar: 10, tipe: 'teks' },
            { kunci: 'tanggal_mulai', judul: 'Mulai', lebar: 12, tipe: 'tanggal' },
            { kunci: 'tanggal_target', judul: 'Target', lebar: 12, tipe: 'tanggal' },
            { kunci: 'tanggal_selesai', judul: 'Selesai', lebar: 12, tipe: 'tanggal' },
            { kunci: 'pic_nama', judul: 'PIC', lebar: 14, tipe: 'teks' },
            { kunci: 'catatan', judul: 'Catatan', lebar: 20, tipe: 'teks' }
        ],
        ambil: async ({ bulan, tahun }) => {
            const p = periode('p.tanggal_mulai', bulan, tahun);
            const hasil = await db.query(
                `SELECT p.nama_client, p.jenis_layanan, p.tahap_saat_ini, p.persentase_progres, p.status,
                        p.tanggal_mulai, p.tanggal_target, p.tanggal_selesai, pr.nama AS pic_nama, p.catatan
                 FROM progres_pekerjaan p LEFT JOIN profil pr ON pr.id_profil = p.profil_id
                 WHERE ${p.sql}
                 ORDER BY p.tanggal_mulai, p.progres_id`,
                p.nilai
            );
            return hasil.rows.map((b) => ({ ...b, persen: `${b.persentase_progres}%` }));
        }
    },
    'klapper-akta': {
        nama: 'Klapper Buku Daftar Akta',
        tabel: 'klapper_akta',
        laporan: kolomKlapper,
        ambil: ambilKlapper('klapper_akta', 'tanggal_akta', 'sifat_akta', 'nomor_akta')
    },
    'klapper-legalisasi': {
        nama: 'Klapper Surat Disahkan',
        tabel: 'klapper_legalisasi',
        laporan: kolomKlapper,
        ambil: ambilKlapper('klapper_legalisasi', 'tanggal_legalisasi', 'sifat_legalisasi', 'nomor_legalisasi')
    }
};

module.exports = { LAPORAN_LAIN };