-- Patch bagian 4. Aman dijalankan berulang kali (idempotent).
-- Jalankan dengan: npm run migrate

-- 1) Data identitas: tempat lahir, tanggal lahir, pekerjaan
ALTER TABLE buku_tamu
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);
ALTER TABLE akta
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);
ALTER TABLE wasiat
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);
ALTER TABLE protes
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);
ALTER TABLE surat_dibukukan
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);
ALTER TABLE surat_disahkan
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);
ALTER TABLE copie_collationne
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);
ALTER TABLE regist_pt
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);
ALTER TABLE regist_cv
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);
ALTER TABLE yayasan
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);
ALTER TABLE adopsi_anak
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);
ALTER TABLE hibah
    ADD COLUMN IF NOT EXISTS tempat_lahir  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
    ADD COLUMN IF NOT EXISTS pekerjaan     VARCHAR(100);

-- 2) Nomor buku kembali ke 1 setiap bulan: nomor unik per (nomor, bulan, tahun), bukan per tahun
DROP INDEX IF EXISTS uq_akta_nomor;
DROP INDEX IF EXISTS uq_wasiat_nomor;
DROP INDEX IF EXISTS uq_surat_dibukukan_nomor;
DROP INDEX IF EXISTS uq_surat_disahkan_nomor;
DROP INDEX IF EXISTS uq_protes_nomor;
DROP INDEX IF EXISTS uq_cc_nomor;

CREATE UNIQUE INDEX IF NOT EXISTS uq_akta_nomor_bulan            ON akta (nomor_akta, bulan, tahun)              WHERE NOT nihil AND dihapus_pada IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_wasiat_nomor_bulan          ON wasiat (nomor_akta, bulan, tahun)            WHERE NOT nihil AND dihapus_pada IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_surat_dibukukan_nomor_bulan ON surat_dibukukan (nomor_regist, bulan, tahun) WHERE NOT nihil AND dihapus_pada IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_surat_disahkan_nomor_bulan  ON surat_disahkan (nomor_regist, bulan, tahun)  WHERE NOT nihil AND dihapus_pada IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_protes_nomor_bulan          ON protes (nomor_protes, bulan, tahun)          WHERE NOT nihil AND dihapus_pada IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_cc_nomor_bulan              ON copie_collationne (nomor_regist, bulan, tahun) WHERE NOT nihil AND dihapus_pada IS NULL;

-- 3) Sesi lama otomatis tidak berlaku setelah kata sandi diubah/direset
ALTER TABLE profil ADD COLUMN IF NOT EXISTS password_diubah_pada TIMESTAMPTZ;
