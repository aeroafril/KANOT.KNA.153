"use client";

import React, { useEffect, useRef, useState } from "react";
import { api, unduh } from "@/lib/api";
import { buatUrl, useApi } from "@/lib/useApi";
import { useMe } from "@/lib/useMe";
import {
  BULAN,
  BULAN_OPSI,
  TAHUN,
  formatRupiah,
  formatTanggal,

  pesanError,
  tanggalLokal,
} from "@/lib/format";
import type { BukuConfig, FieldDef } from "@/lib/buku-config";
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
import { Card, FormError, Modal, NoticeBar, Pagination, type Notice } from "@/components/common";

type Row = Record<string, string | number | boolean | null | undefined> & {
  nihil: boolean;
  bulan?: number;
  tahun?: number;
};

interface Periode {
  periode: string;
  jumlah_data: number;
  nihil: boolean;
  terkunci: boolean;
  status_verifikasi: string;
  bisa_nihil: boolean;
}

interface Saran {
  nama: string;
}

const LIMIT_AWAL = 10;

function labelPeriode(row: Row, tanggalKey?: string) {
  if (tanggalKey) {
    const [tahun, bulan] = String(row[tanggalKey] ?? "").slice(0, 7).split("-");
    return `${BULAN[Number(bulan) - 1] ?? "-"} ${tahun ?? ""}`;
  }
  return `${BULAN[(row.bulan ?? 1) - 1]} ${row.tahun ?? ""}`;
}

function tampilNilai(f: FieldDef, nilai: string | number | boolean | null | undefined) {
  if (nilai === null || nilai === undefined || nilai === "") return "-";
  if (f.tipe === "tanggal") return formatTanggal(String(nilai));
  if (f.tipe === "uang") return formatRupiah(nilai as string | number);
  return String(nilai);
}

export default function BukuData({ config }: { config: BukuConfig }) {
  const { slug, pk, fields } = config;
  // Buku registrasi (PT, CV, dst.) memakai endpoint "registrasi/" dan tidak punya kunci periode.
  const registrasi = Boolean(config.tanggalKey);
  const base = registrasi ? "registrasi" : "reportorium";
  const me = useMe();
  const isNotaris = me?.peran === "Notaris";

  const [tick, setTick] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(LIMIT_AWAL);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [showNihil, setShowNihil] = useState(false);
  const [nihilMonth, setNihilMonth] = useState("01");
  const [nihilYear, setNihilYear] = useState("2026");
  const [nihilError, setNihilError] = useState("");

  const [notice, setNotice] = useState<Notice | null>(null);

  const [klienQuery, setKlienQuery] = useState("");
  const [klienAktif, setKlienAktif] = useState(false);
  const timerKlien = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerKlien.current) window.clearTimeout(timerKlien.current);
    };
  }, []);

  const daftar = useApi<Row[]>(
    buatUrl(`${base}/${slug}`, {
      page,
      limit,
      q: searchQuery,
      bulan: !registrasi && filterMonth ? Number(filterMonth) : undefined,
      tahun: filterYear,
    }),
    tick
  );

  const periode = useApi<Periode>(
    !registrasi && filterMonth && filterYear
      ? buatUrl(`reportorium/${slug}/periode`, { bulan: Number(filterMonth), tahun: filterYear })
      : null,
    tick
  );

  const saran = useApi<Saran[]>(
    showForm && klienQuery.length >= 2
      ? buatUrl("buku-tamu/cari", { nama: klienQuery })
      : null
  );

  const rows = daftar.data ?? [];
  const totalHalaman = daftar.meta?.total_halaman ?? 1;
  const total = daftar.meta?.total ?? 0;
  const refresh = () => setTick((t) => t + 1);
  // Pesan ditampilkan di atas halaman, jadi gulir ke atas agar pasti terlihat.
  const kabar = (n: Notice) => {
    setNotice(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const setValue = (key: string, nilai: string) =>
    setValues((prev) => ({ ...prev, [key]: nilai }));

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setValues({});
    setFormError("");
    setKlienQuery("");
    setKlienAktif(false);
  };

  const handleOpenAdd = () => {
    resetForm();
    setNotice(null);
    const awal: Record<string, string> = {};
    for (const f of fields) {
      awal[f.key] = f.tipe === "tanggal" && f.wajib ? tanggalLokal(new Date()) : "";
    }
    setValues(awal);
    setShowForm(true);
  };

  const handleEdit = (row: Row) => {
    resetForm();
    setNotice(null);
    const awal: Record<string, string> = {};
    for (const f of fields) {
      const nilai = row[f.key];
      awal[f.key] =
        nilai === null || nilai === undefined
          ? ""
          : f.tipe === "tanggal"
            ? String(nilai).slice(0, 10)
            : String(nilai);
    }
    setValues(awal);
    setEditingId(Number(row[pk]));
    setShowForm(true);
  };

  const handleDelete = async (row: Row) => {
    const pesan = row.nihil
      ? "Hapus status NIHIL periode ini?"
      : "Hapus data ini? Tindakan ini dicatat pada riwayat aktivitas.";
    if (!window.confirm(pesan)) return;
    try {
      await api(`${base}/${slug}/${row[pk]}`, { method: "DELETE" });
      kabar({ tipe: "ok", teks: "Data berhasil dihapus." });
      refresh();
    } catch (err) {
      kabar({ tipe: "error", teks: pesanError(err) });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const body: Record<string, string | number | null> = {};
    for (const f of fields) {
      const v = (values[f.key] ?? "").trim();
      if ((f.wajib || (f.otomatis && editingId !== null)) && !v) {
        setFormError(`${f.label} wajib diisi.`);
        return;
      }
      if (editingId !== null) {
        body[f.key] = f.tipe === "uang" ? (v === "" ? null : Number(v)) : v;
      } else if (v !== "") {
        body[f.key] = f.tipe === "uang" ? Number(v) : v;
      }
    }

    setSaving(true);
    try {
      if (editingId !== null) {
        await api(`${base}/${slug}/${editingId}`, { method: "PATCH", json: body });
        setNotice({ tipe: "ok", teks: "Perubahan berhasil disimpan." });
      } else {
        await api(`${base}/${slug}`, { method: "POST", json: body });
        setNotice({ tipe: "ok", teks: "Data berhasil dicatat." });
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

  const handleOpenNihil = () => {
    const sekarang = new Date();
    setNihilMonth(String(sekarang.getMonth() + 1).padStart(2, "0"));
    setNihilYear(String(sekarang.getFullYear()));
    setNihilError("");
    setShowNihil(true);
  };

  const handleSaveNihil = async (e: React.FormEvent) => {
    e.preventDefault();
    setNihilError("");
    setSaving(true);
    try {
      // Backend menolak NIHIL pada bulan yang sudah berisi data atau belum berjalan.
      await api(`${base}/${slug}/nihil`, {
        method: "POST",
        json: { bulan: Number(nihilMonth), tahun: Number(nihilYear) },
      });
      setShowNihil(false);
      setNotice({ tipe: "ok", teks: "Periode berhasil ditandai NIHIL." });
      refresh();
    } catch (err) {
      setNihilError(pesanError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleVerifikasi = async (batal: boolean) => {
    const pesan = batal
      ? "Batalkan verifikasi? Data periode ini dapat diubah kembali."
      : "Verifikasi periode ini? Setelah diverifikasi data periode terkunci dan tidak dapat diubah.";
    if (!window.confirm(pesan)) return;
    try {
      await api(batal ? "laporan/batal-verifikasi" : "laporan/verifikasi", {
        method: "POST",
        json: { jenis_buku: slug, bulan: Number(filterMonth), tahun: Number(filterYear) },
      });
      kabar({
        tipe: "ok",
        teks: batal ? "Verifikasi dibatalkan." : "Periode berhasil diverifikasi.",
      });
      refresh();
    } catch (err) {
      kabar({ tipe: "error", teks: pesanError(err) });
    }
  };

  const handleDownload = async (format: "pdf" | "xlsx") => {
    // Tanpa filter: pakai bulan/tahun berjalan (registrasi: seluruh tahun berjalan).
    const sekarang = new Date();
    const tahun = filterYear || String(sekarang.getFullYear());
    const bulan = registrasi ? "" : filterMonth || String(sekarang.getMonth() + 1).padStart(2, "0");
    const periodeTeks = bulan ? `${BULAN[Number(bulan) - 1]} ${tahun}` : `tahun ${tahun}`;
    try {
      await unduh(
        buatUrl("laporan/export", {
          jenis_buku: slug,
          bulan: bulan ? Number(bulan) : undefined,
          tahun,
          format,
        }),
        `${slug}.${format}`
      );
      kabar({ tipe: "ok", teks: `Laporan ${config.judul} (${periodeTeks}) diunduh sebagai ${format.toUpperCase()}.` });
    } catch (err) {
      kabar({ tipe: "error", teks: `${pesanError(err)} (${periodeTeks}). Atur filter bulan/tahun lalu coba lagi.` });
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  };

  const handleReset = () => {
    setSearchInput("");
    setSearchQuery("");
    setFilterMonth("");
    setFilterYear("");
    setPage(1);
  };

  const handleKlienChange = (key: string, nilai: string) => {
    setValue(key, nilai);
    setKlienAktif(true);
    if (timerKlien.current) window.clearTimeout(timerKlien.current);
    timerKlien.current = window.setTimeout(() => setKlienQuery(nilai.trim()), 300);
  };

  const renderField = (f: FieldDef) => {
    const id = `f_${f.key}`;
    const nilai = values[f.key] ?? "";
    return (
      <div key={f.key} className={`relative ${f.penuh ? "sm:col-span-2 lg:col-span-3" : ""}`}>
        <label htmlFor={id} className={labelClass}>
          {f.label}
          {f.wajib && <span className="text-zinc-500"> *</span>}
        </label>
        <input
          id={id}
          type={f.tipe === "tanggal" ? "date" : f.tipe === "uang" ? "number" : "text"}
          min={f.tipe === "uang" ? 0 : undefined}
          step={f.tipe === "uang" ? "any" : undefined}
          maxLength={f.maks}
          placeholder={f.placeholder}
          autoComplete="off"
          className={inputClass}
          value={nilai}
          disabled={saving}
          onChange={(e) =>
            f.klien ? handleKlienChange(f.key, e.target.value) : setValue(f.key, e.target.value)
          }
          onBlur={f.klien ? () => window.setTimeout(() => setKlienAktif(false), 150) : undefined}
        />
        {f.otomatis && editingId === null && (
          <p className="mt-1 text-xs text-zinc-500">
            Kosongkan agar nomor terisi otomatis (urut per bulan, kembali ke 1 setiap berganti bulan).
          </p>
        )}
        {f.klien && klienAktif && (saran.data?.length ?? 0) > 0 && (
          <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-48 overflow-y-auto border border-zinc-300 bg-white shadow-lg">
            {saran.data?.map((s, i) => (
              <button
                key={`${s.nama}-${i}`}
                type="button"
                onMouseDown={(ev) => {
                  ev.preventDefault();
                  setValue(f.key, s.nama);
                  setKlienAktif(false);
                  setKlienQuery("");
                }}
                className="w-full cursor-pointer border-b border-zinc-100 px-3.5 py-2 text-left text-sm text-zinc-900 hover:bg-zinc-100"
              >
                {s.nama}
                <span className="ml-2 text-xs text-zinc-500">dari Buku Tamu</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  let nomorUrut = (page - 1) * limit;
  const baris = rows.map((row) => ({ row, no: row.nihil ? null : ++nomorUrut }));
  const kolomTotal = fields.length + 2;

  return (
    <div className="space-y-6 text-zinc-900">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-black sm:text-3xl">{config.judul}</h1>
        <p className="mt-1 max-w-3xl text-sm text-zinc-500">{config.deskripsi}</p>
      </div>

      <NoticeBar notice={notice} onClose={() => setNotice(null)} />

      {!showForm && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleOpenAdd} className={btnPrimary}>
            {config.labelTambah}
          </button>
          <button type="button" onClick={handleOpenNihil} className={btnSecondary}>
            Nihil
          </button>
        </div>
      )}

      {showForm && (
        <Card>
          <h2 className="mb-5 text-lg font-bold text-black">
            {editingId !== null ? `Edit ${config.judul}` : `Input ${config.judul}`}
          </h2>
          <FormError pesan={formError} />
          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {fields.map(renderField)}
            </div>
            <div className="mt-5 flex gap-2 border-t border-zinc-200 pt-4">
              <button type="submit" disabled={saving} className={btnPrimary}>
                {saving ? "Menyimpan..." : editingId !== null ? "Simpan Perubahan" : "Simpan"}
              </button>
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className={`${btnSecondary}`}
              >
                Batal
              </button>
            </div>
          </form>
        </Card>
      )}

      {!showForm && (
        <Card>
          <div className="mb-4 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="text"
                placeholder="Cari data..."
                className={`${inputClass} sm:w-64`}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <button type="submit" className={btnDark}>
                Cari
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              {!registrasi && (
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
              )}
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
              {(searchQuery || filterMonth || filterYear) && (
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

          {periode.data && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-zinc-300 bg-zinc-50 px-4 py-3 text-sm">
              <span>
                Periode <strong>{periode.data.periode}</strong>: {periode.data.jumlah_data} data
                {periode.data.nihil ? " · NIHIL" : ""} · Status{" "}
                <strong>{periode.data.status_verifikasi}</strong>
                {periode.data.terkunci ? " (terkunci)" : ""}
              </span>
              {isNotaris && (
                <button
                  type="button"
                  onClick={() => handleVerifikasi(periode.data?.terkunci ?? false)}
                  className={periode.data.terkunci ? btnSecondary : btnPrimary}
                >
                  {periode.data.terkunci ? "Batalkan Verifikasi" : "Verifikasi Periode"}
                </button>
              )}
            </div>
          )}

          <div
            className={`overflow-x-auto transition-opacity ${daftar.loading ? "opacity-60" : ""}`}
          >
            <table className="w-full min-w-[900px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={`${th} w-14 text-center`}>No</th>
                  {fields.map((f) => (
                    <th key={f.key} className={th}>
                      {f.label}
                    </th>
                  ))}
                  <th className={`${th} w-32 text-center`}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {baris.map(({ row, no }) => {
                  const id = Number(row[pk]);
                  if (row.nihil) {
                    return (
                      <tr key={id} className="bg-zinc-50">
                        <td className={`${td} text-center text-zinc-400`}>---</td>
                        <td
                          className={`${td} text-center font-bold tracking-[0.2em] text-black`}
                          colSpan={fields.length}
                        >
                          N I H I L · {labelPeriode(row, config.tanggalKey)}
                        </td>
                        <td className={td}>
                          <div className="flex justify-center">
                            {isNotaris && (
                              <button
                                type="button"
                                onClick={() => handleDelete(row)}
                                className={`${btnSmall} bg-zinc-500 hover:bg-zinc-600`}
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={id} className="hover:bg-zinc-50">
                      <td className={`${td} text-center font-bold text-zinc-500`}>{no}</td>
                      {fields.map((f, i) => (
                        <td
                          key={f.key}
                          className={`${td} ${i === 0 ? "whitespace-nowrap font-semibold" : ""} ${
                            f.tipe === "tanggal" ? "whitespace-nowrap" : ""
                          }`}
                        >
                          {tampilNilai(f, row[f.key])}
                        </td>
                      ))}
                      <td className={td}>
                        <div className="flex justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEdit(row)}
                            className={`${btnSmall} bg-zinc-800 hover:bg-black`}
                          >
                            Edit
                          </button>
                          {isNotaris && (
                            <button
                              type="button"
                              onClick={() => handleDelete(row)}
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
                    <td colSpan={kolomTotal} className={`${td} py-10 text-center text-zinc-500`}>
                      {daftar.error ?? "Belum ada data yang sesuai."}
                    </td>
                  </tr>
                )}
                {daftar.loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={kolomTotal} className={`${td} py-10 text-center text-zinc-500`}>
                      Memuat data...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={page}
            totalHalaman={totalHalaman}
            total={total}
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

      {showNihil && (
        <Modal
          judul="Registrasi NIHIL Bulanan"
          deskripsi="Catat bulan tanpa data (kosong) secara resmi untuk laporan bulanan."
        >
          <FormError pesan={nihilError} />
          <form onSubmit={handleSaveNihil}>
            <div className="mb-6 space-y-4">
              <div>
                <label htmlFor="nihil_bulan" className={labelClass}>
                  Pilih Bulan
                </label>
                <select
                  id="nihil_bulan"
                  value={nihilMonth}
                  onChange={(e) => setNihilMonth(e.target.value)}
                  className={`${inputClass} h-[42px]`}
                >
                  {BULAN_OPSI.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="nihil_tahun" className={labelClass}>
                  Pilih Tahun
                </label>
                <select
                  id="nihil_tahun"
                  value={nihilYear}
                  onChange={(e) => setNihilYear(e.target.value)}
                  className={`${inputClass} h-[42px]`}
                >
                  {TAHUN.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNihil(false)}
                disabled={saving}
                className={btnSecondary}
              >
                Batal
              </button>
              <button type="submit" disabled={saving} className={btnPrimary}>
                {saving ? "Menyimpan..." : "Simpan NIHIL"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
