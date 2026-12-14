"use client";

import React, { useEffect, useRef, useState } from "react";
import { api, unduh } from "@/lib/api";
import { buatUrl, useApi } from "@/lib/useApi";
import { useMe } from "@/lib/useMe";
import {
  BULAN_OPSI,
  TAHUN,
  formatJam,
  formatTanggal,
  BULAN,
  jamLokal,
  pesanError,
  tanggalLokal,
} from "@/lib/format";
import {
  btnDark,
  btnPrimary,
  btnSecondary,
  btnSmall,
  inputClass,
  labelClass,
  selectClass,
  td,
  th,
} from "@/lib/ui";
import { Card, FormError, NoticeBar, Pagination, type Notice } from "@/components/common";

const LIMIT_AWAL = 10;
const STATUS = ["Proses", "Selesai", "Dibatalkan"] as const;
const KATEGORI = ["Perorangan", "CV", "PT", "Yayasan"];

type Kunjungan = {
  id_buku_tamu: number;
  id_profil: number | null;
  nik: string | null;
  nama: string;
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  pekerjaan: string | null;
  tanggal: string;
  jam_masuk: string | null;
  jam_keluar: string | null;
  tujuan: string | null;
  kategori: string | null;
  status: string;
  catatan: string | null;
};

type Detail = Kunjungan & { telepon: string | null; alamat: string | null };
type Saran = {
  nik: string | null;
  nama: string;
  telepon: string | null;
  alamat: string | null;
  tempat_lahir: string | null;
  tanggal_lahir: string | null;
  pekerjaan: string | null;
};

type Form = {
  nik: string;
  nama: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  pekerjaan: string;
  telepon: string;
  alamat: string;
  tujuan: string;
  kategori: string;
  tanggal: string;
  jam_masuk: string;
  jam_keluar: string;
  catatan: string;
  status: string;
};

const kosong: Form = {
  nik: "",
  nama: "",
  tempat_lahir: "",
  tanggal_lahir: "",
  pekerjaan: "",
  telepon: "",
  alamat: "",
  tujuan: "",
  kategori: "",
  tanggal: "",
  jam_masuk: "",
  jam_keluar: "",
  catatan: "",
  status: "Proses",
};

const badgeStatus: Record<string, string> = {
  Proses: "border-zinc-400 bg-zinc-200 text-zinc-900",
  Selesai: "border-zinc-900 bg-zinc-900 text-white",
  Dibatalkan: "border-zinc-300 bg-white text-zinc-500 line-through",
};

export default function BukuTamuPage() {
  const me = useMe();
  const isNotaris = me?.peran === "Notaris";

  const [tick, setTick] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(LIMIT_AWAL);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Form>(kosong);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const [namaQuery, setNamaQuery] = useState("");
  const [saranAktif, setSaranAktif] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const daftar = useApi<Kunjungan[]>(
    buatUrl("buku-tamu", {
      page,
      limit,
      q: searchQuery,
      status: filterStatus,
      bulan: filterMonth ? Number(filterMonth) : undefined,
      tahun: filterYear,
    }),
    tick
  );
  const saran = useApi<Saran[]>(
    showForm && editingId === null && namaQuery.length >= 2
      ? buatUrl("buku-tamu/cari", { nama: namaQuery })
      : null
  );

  const rows = daftar.data ?? [];
  const refresh = () => setTick((t) => t + 1);
  const set = (key: keyof Form, nilai: string) => setForm((f) => ({ ...f, [key]: nilai }));
  const bisaUbah = (r: Kunjungan) => isNotaris || (me !== null && r.id_profil === me.id_profil);

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(kosong);
    setFormError("");
    setNamaQuery("");
    setSaranAktif(false);
  };

  const handleOpenAdd = () => {
    resetForm();
    setNotice(null);
    const sekarang = new Date();
    setForm({ ...kosong, tanggal: tanggalLokal(sekarang), jam_masuk: jamLokal(sekarang) });
    setShowForm(true);
  };

  const handleEdit = async (r: Kunjungan) => {
    resetForm();
    setNotice(null);
    try {
      // Detail memuat NIK, telepon, dan alamat lengkap (di daftar NIK tersamar).
      const res = await api<Detail>(`buku-tamu/${r.id_buku_tamu}`);
      const d = res.data;
      setForm({
        nik: d.nik ?? "",
        nama: d.nama ?? "",
        tempat_lahir: d.tempat_lahir ?? "",
        tanggal_lahir: d.tanggal_lahir ? d.tanggal_lahir.slice(0, 10) : "",
        pekerjaan: d.pekerjaan ?? "",
        telepon: d.telepon ?? "",
        alamat: d.alamat ?? "",
        tujuan: d.tujuan ?? "",
        kategori: d.kategori ?? "",
        tanggal: d.tanggal ? d.tanggal.slice(0, 10) : "",
        jam_masuk: d.jam_masuk ? d.jam_masuk.slice(0, 5) : "",
        jam_keluar: d.jam_keluar ? d.jam_keluar.slice(0, 5) : "",
        catatan: d.catatan ?? "",
        status: d.status ?? "Proses",
      });
      setEditingId(r.id_buku_tamu);
      setShowForm(true);
    } catch (err) {
      setNotice({ tipe: "error", teks: pesanError(err) });
    }
  };

  const handleDelete = async (r: Kunjungan) => {
    if (!window.confirm(`Hapus kunjungan ${r.nama}? Tindakan ini dicatat pada riwayat aktivitas.`)) return;
    try {
      await api(`buku-tamu/${r.id_buku_tamu}`, { method: "DELETE" });
      setNotice({ tipe: "ok", teks: "Kunjungan berhasil dihapus." });
      refresh();
    } catch (err) {
      setNotice({ tipe: "error", teks: pesanError(err) });
    }
  };

  const handleStatus = async (r: Kunjungan, status: string) => {
    try {
      await api(`buku-tamu/${r.id_buku_tamu}`, { method: "PATCH", json: { status } });
      refresh();
    } catch (err) {
      setNotice({ tipe: "error", teks: pesanError(err) });
    }
  };

  const handleJamKeluar = async (r: Kunjungan) => {
    try {
      await api(`buku-tamu/${r.id_buku_tamu}/jam-keluar`, { method: "PATCH", json: {} });
      setNotice({ tipe: "ok", teks: `Jam keluar ${r.nama} dicatat.` });
      refresh();
    } catch (err) {
      setNotice({ tipe: "error", teks: pesanError(err) });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const nama = form.nama.trim();
    const tujuan = form.tujuan.trim();
    if (!nama || !tujuan) {
      setFormError("Nama dan tujuan kunjungan wajib diisi.");
      return;
    }

    const nik = form.nik.replace(/\D/g, "");
    const isi: Record<string, string> = {
      nik,
      nama,
      tempat_lahir: form.tempat_lahir.trim(),
      tanggal_lahir: form.tanggal_lahir,
      pekerjaan: form.pekerjaan.trim(),
      telepon: form.telepon.trim(),
      alamat: form.alamat.trim(),
      tujuan,
      kategori: form.kategori.trim(),
      tanggal: form.tanggal,
      jam_masuk: form.jam_masuk,
      catatan: form.catatan.trim(),
    };

    setSaving(true);
    try {
      if (editingId !== null) {
        await api(`buku-tamu/${editingId}`, {
          method: "PATCH",
          json: { ...isi, jam_keluar: form.jam_keluar, status: form.status },
        });
        setNotice({ tipe: "ok", teks: "Perubahan berhasil disimpan." });
      } else {
        const body = Object.fromEntries(Object.entries(isi).filter(([, v]) => v !== ""));
        await api("buku-tamu", { method: "POST", json: body });
        setNotice({ tipe: "ok", teks: "Kunjungan berhasil dicatat." });
        setPage(1);
      }
      resetForm();
      refresh();
    } catch (err) {
      setFormError(pesanError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleNamaChange = (nilai: string) => {
    set("nama", nilai);
    setSaranAktif(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNamaQuery(nilai.trim()), 300);
  };

  const handleDownload = async (format: "pdf" | "xlsx") => {
    // Tanpa filter: pakai bulan/tahun berjalan.
    const sekarang = new Date();
    const tahun = filterYear || String(sekarang.getFullYear());
    const bulan = filterMonth || String(sekarang.getMonth() + 1).padStart(2, "0");
    const periodeTeks = `${BULAN[Number(bulan) - 1]} ${tahun}`;
    try {
      await unduh(
        buatUrl("laporan/export", { jenis_buku: "buku-tamu", bulan: Number(bulan), tahun, format }),
        `buku-tamu.${format}`
      );
      setNotice({ tipe: "ok", teks: `Laporan Buku Tamu (${periodeTeks}) diunduh sebagai ${format.toUpperCase()}.` });
    } catch (err) {
      setNotice({ tipe: "error", teks: `${pesanError(err)} (${periodeTeks}). Atur filter bulan/tahun lalu coba lagi.` });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  };

  const handleReset = () => {
    setSearchInput("");
    setSearchQuery("");
    setFilterStatus("");
    setFilterMonth("");
    setFilterYear("");
    setPage(1);
  };

  const filterAktif = searchQuery || filterStatus || filterMonth || filterYear;

  return (
    <div className="space-y-6 text-zinc-900">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-black sm:text-3xl">Buku Tamu Klien</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-500">
          Kelola registrasi kunjungan klien dan gunakan filter tahun/bulan untuk memantau data historis.
        </p>
      </div>

      <NoticeBar notice={notice} onClose={() => setNotice(null)} />

      {!showForm && (
        <div>
          <button type="button" onClick={handleOpenAdd} className={btnPrimary}>
            + Registrasi Klien Baru
          </button>
        </div>
      )}

      {showForm && (
        <Card>
          <h2 className="mb-5 text-lg font-bold text-black">
            {editingId !== null ? "Edit Data Kunjungan" : "Registrasi Klien Baru"}
          </h2>
          <FormError pesan={formError} />
          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="relative">
                <label htmlFor="nama" className={labelClass}>
                  Nama Klien <span className="text-zinc-500">*</span>
                </label>
                <input
                  id="nama"
                  type="text"
                  maxLength={150}
                  autoComplete="off"
                  placeholder="Ketik nama klien..."
                  className={inputClass}
                  value={form.nama}
                  disabled={saving}
                  onChange={(e) => handleNamaChange(e.target.value)}
                  onBlur={() => window.setTimeout(() => setSaranAktif(false), 150)}
                />
                {saranAktif && editingId === null && (saran.data?.length ?? 0) > 0 && (
                  <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-48 overflow-y-auto border border-zinc-300 bg-white shadow-lg">
                    {saran.data?.map((s, i) => (
                      <button
                        key={`${s.nama}-${i}`}
                        type="button"
                        onMouseDown={(ev) => {
                          ev.preventDefault();
                          setForm((f) => ({
                            ...f,
                            nama: s.nama,
                            tempat_lahir: s.tempat_lahir ?? f.tempat_lahir,
                            tanggal_lahir: s.tanggal_lahir ? s.tanggal_lahir.slice(0, 10) : f.tanggal_lahir,
                            pekerjaan: s.pekerjaan ?? f.pekerjaan,
                            nik: s.nik ?? f.nik,
                            telepon: s.telepon ?? f.telepon,
                            alamat: s.alamat ?? f.alamat,
                          }));
                          setSaranAktif(false);
                          setNamaQuery("");
                        }}
                        className="w-full cursor-pointer border-b border-zinc-100 px-3.5 py-2 text-left text-sm text-zinc-900 hover:bg-zinc-100"
                      >
                        <span className="font-semibold">{s.nama}</span>
                        <span className="ml-2 text-xs text-zinc-500">klien terdaftar (isi data otomatis)</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="nik" className={labelClass}>
                  NIK
                </label>
                <input
                  id="nik"
                  type="text"
                  inputMode="numeric"
                  maxLength={20}
                  placeholder="16 digit angka"
                  className={inputClass}
                  value={form.nik}
                  disabled={saving}
                  onChange={(e) => set("nik", e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="tempat_lahir" className={labelClass}>
                  Tempat Lahir
                </label>
                <input
                  id="tempat_lahir"
                  type="text"
                  maxLength={100}
                  placeholder="Contoh: Malang"
                  className={inputClass}
                  value={form.tempat_lahir}
                  disabled={saving}
                  onChange={(e) => set("tempat_lahir", e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="tanggal_lahir" className={labelClass}>
                  Tanggal Lahir
                </label>
                <input
                  id="tanggal_lahir"
                  type="date"
                  className={inputClass}
                  value={form.tanggal_lahir}
                  disabled={saving}
                  onChange={(e) => set("tanggal_lahir", e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="pekerjaan" className={labelClass}>
                  Pekerjaan
                </label>
                <input
                  id="pekerjaan"
                  type="text"
                  maxLength={100}
                  placeholder="Contoh: Wiraswasta"
                  className={inputClass}
                  value={form.pekerjaan}
                  disabled={saving}
                  onChange={(e) => set("pekerjaan", e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="telepon" className={labelClass}>
                  Nomor Telepon
                </label>
                <input
                  id="telepon"
                  type="tel"
                  maxLength={20}
                  placeholder="08xxxxxxxxxx"
                  className={inputClass}
                  value={form.telepon}
                  disabled={saving}
                  onChange={(e) => set("telepon", e.target.value)}
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label htmlFor="alamat" className={labelClass}>
                  Alamat
                </label>
                <input
                  id="alamat"
                  type="text"
                  maxLength={255}
                  className={inputClass}
                  value={form.alamat}
                  disabled={saving}
                  onChange={(e) => set("alamat", e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="tujuan" className={labelClass}>
                  Tujuan Kunjungan <span className="text-zinc-500">*</span>
                </label>
                <input
                  id="tujuan"
                  type="text"
                  maxLength={150}
                  placeholder="Contoh: Konsultasi pendirian PT"
                  className={inputClass}
                  value={form.tujuan}
                  disabled={saving}
                  onChange={(e) => set("tujuan", e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="kategori" className={labelClass}>
                  Kategori
                </label>
                <input
                  id="kategori"
                  type="text"
                  list="daftar-kategori"
                  maxLength={150}
                  placeholder="Pilih atau ketik kategori"
                  className={inputClass}
                  value={form.kategori}
                  disabled={saving}
                  onChange={(e) => set("kategori", e.target.value)}
                />
                <datalist id="daftar-kategori">
                  {KATEGORI.map((k) => (
                    <option key={k} value={k} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="catatan" className={labelClass}>
                  Catatan
                </label>
                <input
                  id="catatan"
                  type="text"
                  maxLength={150}
                  className={inputClass}
                  value={form.catatan}
                  disabled={saving}
                  onChange={(e) => set("catatan", e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="tanggal" className={labelClass}>
                  Tanggal
                </label>
                <input
                  id="tanggal"
                  type="date"
                  className={inputClass}
                  value={form.tanggal}
                  disabled={saving}
                  onChange={(e) => set("tanggal", e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="jam_masuk" className={labelClass}>
                  Jam Masuk
                </label>
                <input
                  id="jam_masuk"
                  type="time"
                  className={inputClass}
                  value={form.jam_masuk}
                  disabled={saving}
                  onChange={(e) => set("jam_masuk", e.target.value)}
                />
              </div>

              {editingId !== null && (
                <>
                  <div>
                    <label htmlFor="jam_keluar" className={labelClass}>
                      Jam Keluar
                    </label>
                    <input
                      id="jam_keluar"
                      type="time"
                      className={inputClass}
                      value={form.jam_keluar}
                      disabled={saving}
                      onChange={(e) => set("jam_keluar", e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="status" className={labelClass}>
                      Status
                    </label>
                    <select
                      id="status"
                      className={`${inputClass} h-[42px]`}
                      value={form.status}
                      disabled={saving}
                      onChange={(e) => set("status", e.target.value)}
                    >
                      {STATUS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="mt-5 flex gap-2 border-t border-zinc-200 pt-4">
              <button type="submit" disabled={saving} className={btnPrimary}>
                {saving ? "Menyimpan..." : editingId !== null ? "Simpan Perubahan" : "Simpan Kunjungan"}
              </button>
              <button type="button" onClick={resetForm} disabled={saving} className={btnSecondary}>
                Batal
              </button>
            </div>
          </form>
        </Card>
      )}

      {!showForm && (
        <Card>
          <div className="mb-4 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-bold text-black">Daftar Buku Tamu Klien</h2>
              <p className="mt-1 text-xs text-zinc-500">
                Menampilkan {rows.length} dari {daftar.meta?.total ?? 0} kunjungan. NIK ditampilkan
                tersamar demi keamanan.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <form onSubmit={handleSearch} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Cari nama klien..."
                  className={`${inputClass} sm:w-56`}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <button type="submit" className={btnDark}>
                  Cari
                </button>
              </form>
              <select
                className={selectClass}
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Semua Status</option>
                {STATUS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                className={selectClass}
                value={filterMonth}
                onChange={(e) => {
                  setFilterMonth(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Semua Bulan</option>
                {BULAN_OPSI.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <select
                className={selectClass}
                value={filterYear}
                onChange={(e) => {
                  setFilterYear(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Semua Tahun</option>
                {TAHUN.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              {filterAktif && (
                <button type="button" onClick={handleReset} className={btnSecondary}>
                  Reset
                </button>
              )}
              {isNotaris && (
                <>
                  <button
                    type="button"
                    onClick={() => handleDownload("pdf")}
                    className={btnDark}
                    title="Unduh laporan PDF sesuai filter bulan/tahun (kosong = bulan berjalan)"
                  >
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload("xlsx")}
                    className={btnDark}
                    title="Unduh laporan Excel sesuai filter bulan/tahun (kosong = bulan berjalan)"
                  >
                    Excel
                  </button>
                </>
              )}
            </div>
          </div>

          <div className={`overflow-x-auto transition-opacity ${daftar.loading ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[1320px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={`${th} w-14 text-center`}>No</th>
                  <th className={th}>Tanggal</th>
                  <th className={th}>Jam Masuk</th>
                  <th className={th}>Jam Keluar</th>
                  <th className={th}>Nama Klien</th>
                  <th className={th}>NIK</th>
                  <th className={th}>Tempat Lahir</th>
                  <th className={th}>Tanggal Lahir</th>
                  <th className={th}>Pekerjaan</th>
                  <th className={th}>Tujuan</th>
                  <th className={th}>Kategori</th>
                  <th className={th}>Status</th>
                  <th className={`${th} w-44 text-center`}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const boleh = bisaUbah(r);
                  return (
                    <tr key={r.id_buku_tamu} className="hover:bg-zinc-50">
                      <td className={`${td} text-center font-bold text-zinc-500`}>
                        {(page - 1) * limit + i + 1}
                      </td>
                      <td className={`${td} whitespace-nowrap`}>{formatTanggal(r.tanggal)}</td>
                      <td className={`${td} whitespace-nowrap`}>{formatJam(r.jam_masuk)}</td>
                      <td className={`${td} whitespace-nowrap`}>{formatJam(r.jam_keluar)}</td>
                      <td className={`${td} font-semibold`}>{r.nama}</td>
                      <td className={`${td} whitespace-nowrap font-mono text-xs`}>{r.nik ?? "-"}</td>
                      <td className={td}>{r.tempat_lahir ?? "-"}</td>
                      <td className={`${td} whitespace-nowrap`}>{formatTanggal(r.tanggal_lahir)}</td>
                      <td className={td}>{r.pekerjaan ?? "-"}</td>
                      <td className={td}>{r.tujuan ?? "-"}</td>
                      <td className={td}>{r.kategori ?? "-"}</td>
                      <td className={td}>
                        <select
                          aria-label={`Status ${r.nama}`}
                          value={r.status}
                          disabled={!boleh}
                          onChange={(e) => handleStatus(r, e.target.value)}
                          className={`cursor-pointer border px-2 py-1 text-xs font-bold disabled:cursor-not-allowed ${
                            badgeStatus[r.status] ?? badgeStatus.Proses
                          }`}
                        >
                          {STATUS.map((s) => (
                            <option key={s} value={s} className="bg-white text-black">
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className={td}>
                        <div className="flex flex-wrap justify-center gap-1.5">
                          <button
                            type="button"
                            disabled={!boleh}
                            onClick={() => handleEdit(r)}
                            className={`${btnSmall} bg-zinc-800 hover:bg-black`}
                          >
                            Edit
                          </button>
                          {!r.jam_keluar && (
                            <button
                              type="button"
                              disabled={!boleh}
                              onClick={() => handleJamKeluar(r)}
                              className={`${btnSmall} bg-zinc-600 hover:bg-zinc-700`}
                              title="Catat jam keluar sekarang"
                            >
                              Keluar
                            </button>
                          )}
                          {isNotaris && (
                            <button
                              type="button"
                              onClick={() => handleDelete(r)}
                              className={`${btnSmall} bg-zinc-500 hover:bg-zinc-600`}
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!daftar.loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={13} className={`${td} py-10 text-center text-zinc-500`}>
                      {daftar.error ?? "Belum ada data kunjungan yang sesuai."}
                    </td>
                  </tr>
                )}
                {daftar.loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={13} className={`${td} py-10 text-center text-zinc-500`}>
                      Memuat data...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            totalHalaman={daftar.meta?.total_halaman ?? 1}
            total={daftar.meta?.total ?? 0}
            loading={daftar.loading}
            onPage={setPage}
            limit={limit}
            onLimit={(n) => {
              setLimit(n);
              setPage(1);
            }}
          />
        </Card>
      )}
    </div>
  );
}
