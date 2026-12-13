const db = require('../config/db');

class Registrasi {
  static async daftar(cfg, { q, tahun, status, limit, offset }, client = db) {
    const kondisi = ['dihapus_pada IS NULL'];
    const nilai = [];

    if (q) {
      nilai.push(`%${db.escapeLike(q)}%`);
      const parameter = `$${nilai.length}`;
      kondisi.push(`(${cfg.cari.map((kolom) => `${kolom} ILIKE ${parameter}`).join(' OR ')})`);
    }
    if (tahun) {
      nilai.push(tahun);
      kondisi.push(`EXTRACT(YEAR FROM tanggal_akta) = $${nilai.length}`);
    }
    if (status && cfg.kolom.status) {
      nilai.push(status);
      kondisi.push(`status = $${nilai.length}`);
    }

    const where = `WHERE ${kondisi.join(' AND ')}`;
    const total = await client.query(
      `SELECT COUNT(*)::int AS total FROM ${cfg.tabel} ${where}`,
      nilai
    );
    const data = await client.query(
      `SELECT * FROM ${cfg.tabel} ${where}
       ORDER BY ${cfg.pk} DESC
       LIMIT $${nilai.length + 1} OFFSET $${nilai.length + 2}`,
      [...nilai, limit, offset]
    );
    return { baris: data.rows, total: total.rows[0].total };
  }

  static async hitungData(cfg, bulan, tahun, client = db) {
    const hasil = await client.query(
      `SELECT COUNT(*)::int AS jumlah FROM ${cfg.tabel}
       WHERE NOT nihil AND dihapus_pada IS NULL
         AND EXTRACT(MONTH FROM ${cfg.tanggal}) = $1 AND EXTRACT(YEAR FROM ${cfg.tanggal}) = $2`,
      [bulan, tahun]
    );
    return hasil.rows[0].jumlah;
  }

  static async cariNihil(cfg, bulan, tahun, client = db) {
    const hasil = await client.query(
      `SELECT * FROM ${cfg.tabel}
       WHERE nihil AND dihapus_pada IS NULL
         AND EXTRACT(MONTH FROM ${cfg.tanggal}) = $1 AND EXTRACT(YEAR FROM ${cfg.tanggal}) = $2`,
      [bulan, tahun]
    );
    return hasil.rows[0] || null;
  }

  // Nomor urut berikutnya dalam satu bulan. Kembali ke 1 setiap berganti bulan.
  static async nomorBerikut(cfg, bulan, tahun, client = db) {
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`${cfg.tabel}:${tahun}-${bulan}`]);
    const hasil = await client.query(
      `SELECT COALESCE(MAX(CASE WHEN ${cfg.nomor} ~ '^[0-9]{1,9}$' THEN ${cfg.nomor}::bigint END), 0) + 1 AS nomor
       FROM ${cfg.tabel}
       WHERE NOT nihil AND dihapus_pada IS NULL
         AND EXTRACT(MONTH FROM ${cfg.tanggal}) = $1 AND EXTRACT(YEAR FROM ${cfg.tanggal}) = $2`,
      [bulan, tahun]
    );
    return Number(hasil.rows[0].nomor);
  }

  static async nomorTerpakai(cfg, nomor, bulan, tahun, kecualiId = null, client = db) {
    const hasil = await client.query(
      `SELECT 1 FROM ${cfg.tabel}
       WHERE NOT nihil AND dihapus_pada IS NULL AND ${cfg.nomor} = $1
         AND EXTRACT(MONTH FROM ${cfg.tanggal}) = $2 AND EXTRACT(YEAR FROM ${cfg.tanggal}) = $3
         AND ($4::int IS NULL OR ${cfg.pk} <> $4)
       LIMIT 1`,
      [nomor, bulan, tahun, kecualiId]
    );
    return hasil.rowCount > 0;
  }

  static async cariById(cfg, id, client = db) {
    const hasil = await client.query(
      `SELECT * FROM ${cfg.tabel} WHERE ${cfg.pk} = $1 AND dihapus_pada IS NULL`,
      [id]
    );
    return hasil.rows[0] || null;
  }

  static async buat(cfg, data, client = db) {
    const kolom = Object.keys(data).filter((k) => k in cfg.kolom);
    const hasil = await client.query(
      `INSERT INTO ${cfg.tabel} (${kolom.join(', ')})
       VALUES (${kolom.map((_, i) => `$${i + 1}`).join(', ')})
       RETURNING *`,
      kolom.map((k) => data[k])
    );
    return hasil.rows[0];
  }

  static async ubah(cfg, id, data, client = db) {
    const kolom = Object.keys(data).filter((k) => k in cfg.kolom);
    if (kolom.length === 0) {
      return Registrasi.cariById(cfg, id, client);
    }
    const set = kolom.map((k, i) => `${k} = $${i + 1}`).join(', ');
    const hasil = await client.query(
      `UPDATE ${cfg.tabel} SET ${set}
       WHERE ${cfg.pk} = $${kolom.length + 1} AND dihapus_pada IS NULL
       RETURNING *`,
      [...kolom.map((k) => data[k]), id]
    );
    return hasil.rows[0] || null;
  }

  static async hapus(cfg, id, client = db) {
    const hasil = await client.query(
      `UPDATE ${cfg.tabel} SET dihapus_pada = NOW()
       WHERE ${cfg.pk} = $1 AND dihapus_pada IS NULL RETURNING ${cfg.pk}`,
      [id]
    );
    return hasil.rowCount > 0;
  }

  static async untukLaporan(cfg, tahun, bulan, client = db) {
    const nilai = [tahun];
    let bulanSql = '';
    if (bulan) {
      nilai.push(bulan);
      bulanSql = `AND EXTRACT(MONTH FROM ${cfg.tanggal}) = $2`;
    }
    const hasil = await client.query(
      `SELECT * FROM ${cfg.tabel}
       WHERE dihapus_pada IS NULL AND NOT nihil
         AND EXTRACT(YEAR FROM ${cfg.tanggal}) = $1 ${bulanSql}
       ORDER BY ${cfg.tanggal} ASC,
                NULLIF(regexp_replace(${cfg.nomor}, '\\D', '', 'g'), '')::numeric ASC NULLS LAST,
                ${cfg.pk} ASC`,
      nilai
    );
    return hasil.rows;
  }
}

module.exports = Registrasi;