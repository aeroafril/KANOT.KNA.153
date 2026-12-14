// Cermin konfigurasi buku di backend (backend/config/bukuConfig.js).
// Validasi akhir (wajib, panjang, format) tetap dilakukan backend.

export type TipeField = "teks" | "tanggal" | "uang";

export interface FieldDef {
  key: string;
  label: string;
  tipe: TipeField;
  wajib?: boolean;
  maks?: number;
  placeholder?: string;
  // Field berisi nama klien: menampilkan saran dari Buku Tamu saat mengetik.
  klien?: boolean;
  // Field lebar penuh di form.
  penuh?: boolean;
  // Nomor yang diisi otomatis backend (urut per bulan, kembali ke 1 tiap bulan).
  otomatis?: boolean;
}

export interface BukuConfig {
  slug: string;
  pk: string;
  judul: string;
  deskripsi: string;
  labelTambah: string;
  fields: FieldDef[];
  // Hanya untuk buku registrasi: kolom tanggal yang menandai periode (baris NIHIL).
  tanggalKey?: string;
}

export const REPORTORIUM: Record<string, BukuConfig> = {
  akta: {
    slug: "akta",
    pk: "akta_id",
    judul: "Buku Daftar Akta",
    deskripsi: "Reportorium akta resmi notaris/PPAT beserta nomor, tanggal, sifat akta, dan nama penghadap.",
    labelTambah: "+ Input Akta Baru",
    fields: [
      { key: "nomor_akta", label: "Nomor Akta", tipe: "teks", wajib: true, maks: 50, placeholder: "Contoh: 12" },
      { key: "tanggal_akta", label: "Tanggal Akta", tipe: "tanggal", wajib: true },
      { key: "sifat_akta", label: "Sifat Akta", tipe: "teks", wajib: true, maks: 150, placeholder: "Contoh: Pendirian PT" },
      { key: "nama_klien", label: "Nama Penghadap", tipe: "teks", wajib: true, maks: 150, klien: true, placeholder: "Cari / ketik nama penghadap..." },
      { key: "ringkasan", label: "Ringkasan", tipe: "teks", maks: 255, penuh: true, placeholder: "Catatan / keterangan akta..." },
      { key: "status", label: "Status", tipe: "teks", maks: 50, placeholder: "Contoh: Draft" },
    ],
  },
  wasiat: {
    slug: "wasiat",
    pk: "wasiat_id",
    judul: "Buku Daftar Wasiat",
    deskripsi: "Daftar akta wasiat beserta nama pewaris/penghadap dan tanggal pelaporan.",
    labelTambah: "+ Input Wasiat Baru",
    fields: [
      { key: "nomor_akta", label: "Nomor Akta", tipe: "teks", wajib: true, maks: 50 },
      { key: "tanggal_akta", label: "Tanggal Akta", tipe: "tanggal", wajib: true },
      { key: "nama_pewaris_penghadap", label: "Nama Pewaris / Penghadap", tipe: "teks", wajib: true, maks: 150, klien: true, placeholder: "Cari / ketik nama..." },
      { key: "nama_notaris", label: "Nama Notaris", tipe: "teks", maks: 150 },
      { key: "tanggal_laporan", label: "Tanggal Laporan", tipe: "tanggal" },
      { key: "status", label: "Status", tipe: "teks", maks: 50 },
    ],
  },
  protes: {
    slug: "protes",
    pk: "id_protes",
    judul: "Buku Daftar Protes",
    deskripsi: "Daftar akta protes beserta debitur, kreditur, dan nominal.",
    labelTambah: "+ Input Protes Baru",
    fields: [
      { key: "nomor_protes", label: "Nomor Protes", tipe: "teks", wajib: true, maks: 50 },
      { key: "tanggal_protes", label: "Tanggal Protes", tipe: "tanggal", wajib: true },
      { key: "nama_debitur", label: "Nama Debitur", tipe: "teks", wajib: true, maks: 150, klien: true, placeholder: "Cari / ketik nama debitur..." },
      { key: "nama_kreditur", label: "Nama Kreditur", tipe: "teks", wajib: true, maks: 150 },
      { key: "nominal", label: "Nominal (Rp)", tipe: "uang" },
      { key: "status", label: "Status", tipe: "teks", maks: 50 },
    ],
  },
  "surat-dibukukan": {
    slug: "surat-dibukukan",
    pk: "id_surat_dibukukan",
    judul: "Buku Daftar Surat Dibukukan (Waarmerking)",
    deskripsi: "Daftar surat di bawah tangan yang dibukukan (waarmerking).",
    labelTambah: "+ Input Surat Baru",
    fields: [
      { key: "nomor_regist", label: "Nomor Regist", tipe: "teks", wajib: true, maks: 50 },
      { key: "tanggal", label: "Tanggal", tipe: "tanggal", wajib: true },
      { key: "para_pihak", label: "Para Pihak", tipe: "teks", wajib: true, maks: 150, klien: true, placeholder: "Cari / ketik nama para pihak..." },
      { key: "sifat", label: "Sifat Surat", tipe: "teks", maks: 150, placeholder: "Contoh: Surat Perjanjian" },
    ],
  },
  "surat-disahkan": {
    slug: "surat-disahkan",
    pk: "id_surat_disahkan",
    judul: "Buku Daftar Surat Disahkan (Legalisasi)",
    deskripsi: "Daftar surat di bawah tangan yang disahkan (legalisasi). Klapper terisi otomatis dari buku ini.",
    labelTambah: "+ Input Surat Baru",
    fields: [
      { key: "nomor_regist", label: "Nomor Regist", tipe: "teks", wajib: true, maks: 50 },
      { key: "tanggal", label: "Tanggal", tipe: "tanggal", wajib: true },
      { key: "para_pihak", label: "Para Pihak", tipe: "teks", wajib: true, maks: 150, klien: true, placeholder: "Cari / ketik nama para pihak..." },
      { key: "sifat", label: "Sifat Surat", tipe: "teks", maks: 150, placeholder: "Contoh: Surat Kuasa" },
    ],
  },
  "copie-collationne": {
    slug: "copie-collationne",
    pk: "id_cc",
    judul: "Buku Copie Collationnee",
    deskripsi: "Daftar pencocokan salinan dokumen dengan surat pengantar dan naskah akta dinas.",
    labelTambah: "+ Tambah Copie Collationnee",
    fields: [
      { key: "nomor_regist", label: "Nomor Regist", tipe: "teks", wajib: true, maks: 50, placeholder: "Contoh: 12/2026" },
      { key: "tanggal", label: "Tanggal", tipe: "tanggal", wajib: true },
      { key: "nama_pemohon", label: "Nama Pemohon", tipe: "teks", wajib: true, maks: 150, klien: true, placeholder: "Cari / ketik nama pemohon..." },
      { key: "judul_dokumen", label: "Judul Dokumen", tipe: "teks", maks: 150, placeholder: "Judul / isi ringkas dokumen..." },
    ],
  },
};

export const REGISTRASI: Record<string, BukuConfig> = {
  pt: {
    slug: "pt",
    pk: "id_regist_pt",
    tanggalKey: "tanggal_akta",
    judul: "Buku Daftar PT",
    deskripsi: "Daftar registrasi buku perseroan terbatas (PT) resmi beserta pengesahan akta.",
    labelTambah: "+ Pendaftaran PT Baru",
    fields: [
      { key: "nomor_akta", label: "Nomor Akta", tipe: "teks", wajib: true, maks: 50 },
      { key: "tanggal_akta", label: "Tanggal Akta", tipe: "tanggal", wajib: true },
      { key: "nama_pt", label: "Nama PT", tipe: "teks", wajib: true, maks: 150 },
      { key: "pendiri", label: "Pendiri", tipe: "teks", maks: 150, klien: true, placeholder: "Cari / ketik nama pendiri..." },
      { key: "modal", label: "Modal Dasar (Rp)", tipe: "uang" },
      { key: "modal_disetor", label: "Modal Disetor (Rp)", tipe: "uang" },
      { key: "sk_kemenkumham", label: "SK Kemenkumham", tipe: "teks", maks: 100 },
      { key: "status", label: "Status", tipe: "teks", maks: 50 },
    ],
  },
  cv: {
    slug: "cv",
    pk: "id_regist_cv",
    tanggalKey: "tanggal_akta",
    judul: "Buku Daftar CV",
    deskripsi: "Daftar registrasi buku persekutuan komanditer (CV) resmi.",
    labelTambah: "+ Pendaftaran CV Baru",
    fields: [
      { key: "nomor_akta", label: "Nomor Akta", tipe: "teks", wajib: true, maks: 50 },
      { key: "tanggal_akta", label: "Tanggal Akta", tipe: "tanggal", wajib: true },
      { key: "nama_cv", label: "Nama CV", tipe: "teks", wajib: true, maks: 150 },
      { key: "pendiri", label: "Pendiri", tipe: "teks", maks: 150, klien: true, placeholder: "Cari / ketik nama pendiri..." },
      { key: "modal", label: "Modal (Rp)", tipe: "uang" },
      { key: "status", label: "Status", tipe: "teks", maks: 50 },
    ],
  },
  yayasan: {
    slug: "yayasan",
    pk: "id_yayasan",
    tanggalKey: "tanggal_akta",
    judul: "Buku Daftar Yayasan",
    deskripsi: "Daftar registrasi yayasan beserta pengesahan Kemenkumham.",
    labelTambah: "+ Pendaftaran Yayasan Baru",
    fields: [
      { key: "nomor_akta", label: "Nomor Akta", tipe: "teks", wajib: true, maks: 50 },
      { key: "tanggal_akta", label: "Tanggal Akta", tipe: "tanggal", wajib: true },
      { key: "nama_yayasan", label: "Nama Yayasan", tipe: "teks", wajib: true, maks: 150 },
      { key: "pendiri", label: "Pendiri", tipe: "teks", maks: 150, klien: true, placeholder: "Cari / ketik nama pendiri..." },
      { key: "alamat", label: "Alamat", tipe: "teks", maks: 255, penuh: true },
      { key: "terdaftar_kemenkumham", label: "Terdaftar Kemenkumham", tipe: "teks", maks: 50 },
      { key: "legalisasi", label: "Legalisasi", tipe: "teks", maks: 20 },
      { key: "tanggal_perubahan", label: "Tanggal Perubahan", tipe: "teks", maks: 20 },
      { key: "keterangan", label: "Keterangan", tipe: "teks", maks: 255, penuh: true },
      { key: "status", label: "Status", tipe: "teks", maks: 20 },
    ],
  },
  adopsi: {
    slug: "adopsi",
    pk: "id_adopsi_anak",
    tanggalKey: "tanggal_akta",
    judul: "Buku Daftar Adopsi Anak",
    deskripsi: "Daftar akta pengangkatan (adopsi) anak beserta penetapan pengadilan.",
    labelTambah: "+ Input Adopsi Baru",
    fields: [
      { key: "nomor_akta", label: "Nomor Akta", tipe: "teks", wajib: true, maks: 50 },
      { key: "tanggal_akta", label: "Tanggal Akta", tipe: "tanggal", wajib: true },
      { key: "nama_anak", label: "Nama Anak", tipe: "teks", wajib: true, maks: 150 },
      { key: "orang_tua_angkat", label: "Orang Tua Angkat", tipe: "teks", maks: 150, klien: true, placeholder: "Cari / ketik nama..." },
      { key: "orang_tua_kandung", label: "Orang Tua Kandung", tipe: "teks", maks: 150 },
      { key: "penetapan_pengadilan", label: "Penetapan Pengadilan", tipe: "teks", maks: 150 },
    ],
  },
  hibah: {
    slug: "hibah",
    pk: "id_hibah",
    tanggalKey: "tanggal_akta",
    judul: "Buku Daftar Hibah",
    deskripsi: "Daftar akta hibah beserta pemberi, penerima, dan objek hibah.",
    labelTambah: "+ Input Data Hibah",
    fields: [
      { key: "nomor_akta", label: "Nomor Akta", tipe: "teks", wajib: true, maks: 50 },
      { key: "tanggal_akta", label: "Tanggal Akta", tipe: "tanggal", wajib: true },
      { key: "pemberi_hibah", label: "Pemberi Hibah", tipe: "teks", wajib: true, maks: 150, klien: true, placeholder: "Cari / ketik nama pemberi..." },
      { key: "penerima_hibah", label: "Penerima Hibah", tipe: "teks", wajib: true, maks: 150 },
      { key: "objek_hibah", label: "Objek Hibah", tipe: "teks", maks: 255, penuh: true },
      { key: "keterangan", label: "Keterangan", tipe: "teks", maks: 255, penuh: true },
      { key: "status", label: "Status", tipe: "teks", maks: 50 },
    ],
  },
};

// Data identitas (tempat lahir, tanggal lahir, pekerjaan) untuk semua buku reportorium
// dan registrasi, ditempatkan tepat setelah kolom nama pihak utama. Kolom pertama
// setiap buku adalah nomor yang diisi otomatis (urut per bulan).
const IDENTITAS: FieldDef[] = [
  { key: "tempat_lahir", label: "Tempat Lahir", tipe: "teks", maks: 100, placeholder: "Contoh: Malang" },
  { key: "tanggal_lahir", label: "Tanggal Lahir", tipe: "tanggal" },
  { key: "pekerjaan", label: "Pekerjaan", tipe: "teks", maks: 100, placeholder: "Contoh: Wiraswasta" },
];

for (const cfg of [...Object.values(REPORTORIUM), ...Object.values(REGISTRASI)]) {
  const posisi = cfg.fields.findIndex((f) => f.klien);
  cfg.fields.splice(posisi + 1, 0, ...IDENTITAS.map((f) => ({ ...f })));
  cfg.fields[0] = {
    ...cfg.fields[0],
    wajib: false,
    otomatis: true,
    placeholder: "Otomatis (urut per bulan)",
  };
}
