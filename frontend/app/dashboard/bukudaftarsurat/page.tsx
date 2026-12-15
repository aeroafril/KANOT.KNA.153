"use client";

import React, { useState } from "react";
import { api, unduh } from "@/lib/api";
import { buatUrl, useApi } from "@/lib/useApi";
import { useMe } from "@/lib/useMe";
import { BULAN, BULAN_OPSI, TAHUN, formatTanggal, pesanError, tanggalLokal } from "@/lib/format";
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

type Tab = "masuk" | "keluar";

type Surat = {
  id_log_surat: number;
  jenis_surat: Tab;
  nomor_surat: string;
  tanggal_surat: string;
  pengirim_penerima: string | null;
  subjek: string | null;
  keterangan: string | null;
  pencatat: string | null;
};

type Form = {
  nomor_surat: string;
  tanggal_surat: string;
  pengirim_penerima: string;
  subjek: string;
  keterangan: string;
};

const LIMIT_AWAL = 10;
const kosong: Form = {
  nomor_surat: "",
  tanggal_surat: "",
  pengirim_penerima: "",
  subjek: "",
  keterangan: "",
};

const label: Record<Tab, { tab: string; pihak: string; tambah: string }> = {
  masuk: { tab: "Surat Masuk", pihak: "Asal Surat (Pengirim)", tambah: "+ Catat Surat Masuk" },
  keluar: { tab: "Surat Keluar", pihak: "Tujuan Surat (Penerima)", tambah: "+ Catat Surat Keluar" },
};

export default function BukuDaftarSurat() {
  const me = useMe();
  const isNotaris = me?.peran === "Notaris";

  const [tab, setTab] = useState<Tab>("masuk");
  const [tick, setTick] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(LIMIT_AWAL);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [filterYear, setFilterYear] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Form>(kosong);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const daftar = useApi<Surat[]>(
    buatUrl("surat", {
      page,
      limit,
      jenis_surat: tab,
      q: searchQuery,
      bulan: filterMonth ? Number(filterMonth) : undefined,
      tahun: filterYear,
    }),
    tick
  );

  const rows = daftar.data ?? [];
  const refresh = () => setTick((t) => t + 1);
  const set = (key: keyof Form, nilai: string) => setForm((f) => ({ ...f, [key]: nilai }));

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(kosong);
    setFormError("");
  };

  const gantiTab = (t: Tab) => {
    setTab(t);
    setPage(1);
    resetForm();
  };

  const handleOpenAdd = () => {
    resetForm();
    setNotice(null);
    setForm({ ...kosong, tanggal_surat: tanggalLokal(new Date()) });
    setShowForm(true);
  };

  const handleEdit = (s: Surat) => {
    resetForm();
    setNotice(null);
    setForm({
      nomor_surat: s.nomor_surat ?? "",
      tanggal_surat: s.tanggal_surat ? s.tanggal_surat.slice(0, 10) : "",
      pengirim_penerima: s.pengirim_penerima ?? "",
      subjek: s.subjek ?? "",
      keterangan: s.keterangan ?? "",
    });
    setEditingId(s.id_log_surat);
    setShowForm(true);
  };

  const handleDelete = async (s: Surat) => {
    if (!window.confirm(`Hapus surat nomor ${s.nomor_surat}? Tindakan ini dicatat pada riwayat aktivitas.`)) return;
    try {
      await api(`surat/${s.id_log_surat}`, { method: "DELETE" });
      setNotice({ tipe: "ok", teks: "Surat berhasil dihapus." });
      refresh();
    } catch (err) {
      setNotice({ tipe: "error", teks: pesanError(err) });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const nomor = form.nomor_surat.trim();
    if (!nomor || !form.tanggal_surat) {
      setFormError("Nomor surat dan tanggal surat wajib diisi.");
      return;
    }
    const isi: Record<string, string> = {
      nomor_surat: nomor,
      tanggal_surat: form.tanggal_surat,
      pengirim_penerima: form.pengirim_penerima.trim(),
      subjek: form.subjek.trim(),
      keterangan: form.keterangan.trim(),
    };

    setSaving(true);
    try {
      if (editingId !== null) {
        await api(`surat/${editingId}`, { method: "PATCH", json: isi });
        setNotice({ tipe: "ok", teks: "Perubahan berhasil disimpan." });
      } else {
        const body = Object.fromEntries(Object.entries(isi).filter(([, v]) => v !== ""));
        await api("surat", { method: "POST", json: { jenis_surat: tab, ...body } });
        setNotice({ tipe: "ok", teks: "Surat berhasil dicatat." });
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

  const handleDownload = async (format: "pdf" | "xlsx") => {
    // Tanpa filter: pakai bulan/tahun berjalan.
    const sekarang = new Date();
    const tahun = filterYear || String(sekarang.getFullYear());
    const bulan = filterMonth || String(sekarang.getMonth() + 1).padStart(2, "0");
    const periodeTeks = `${BULAN[Number(bulan) - 1]} ${tahun}`;
    try {
      await unduh(
        buatUrl("laporan/export", { jenis_buku: `surat-${tab}`, bulan: Number(bulan), tahun, format }),
        `surat-${tab}.${format}`
      );
      setNotice({ tipe: "ok", teks: `Laporan ${label[tab].tab} (${periodeTeks}) diunduh sebagai ${format.toUpperCase()}.` });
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
    setFilterMonth("");
    setFilterYear("");
    setPage(1);
  };

  const tombolTab = (t: Tab) =>
    `cursor-pointer border px-5 py-2.5 text-sm font-semibold transition ${
      tab === t
        ? "border-zinc-900 bg-zinc-900 text-white"
        : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
    }`;

  return (
    <div className="space-y-6 text-zinc-900">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-black sm:text-3xl">Buku Daftar Surat</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Administrasi pencatatan surat masuk dan surat keluar kantor Notaris &amp; PPAT.
        </p>
      </div>

      <div className="flex">
        <button type="button" onClick={() => gantiTab("masuk")} className={tombolTab("masuk")}>
          {label.masuk.tab}
        </button>
        <button type="button" onClick={() => gantiTab("keluar")} className={tombolTab("keluar")}>
          {label.keluar.tab}
        </button>
      </div>

      <NoticeBar notice={notice} onClose={() => setNotice(null)} />

      {!showForm && (
        <div>
          <button type="button" onClick={handleOpenAdd} className={btnPrimary}>
            {label[tab].tambah}
          </button>
        </div>
      )}

      {showForm && (
        <Card>
          <h2 className="mb-5 text-lg font-bold text-black">
            {editingId !== null ? "Edit" : "Catat"} {label[tab].tab}
          </h2>
          <FormError pesan={formError} />
          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="nomor_surat" className={labelClass}>
                  Nomor Surat <span className="text-zinc-500">*</span>
                </label>
                <input
                  id="nomor_surat"
                  type="text"
                  maxLength={50}
                  placeholder="Contoh: 001/MSK/2026"
                  className={inputClass}
                  value={form.nomor_surat}
                  disabled={saving}
                  onChange={(e) => set("nomor_surat", e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="tanggal_surat" className={labelClass}>
                  Tanggal Surat <span className="text-zinc-500">*</span>
                </label>
                <input
                  id="tanggal_surat"
                  type="date"
                  className={inputClass}
                  value={form.tanggal_surat}
                  disabled={saving}
                  onChange={(e) => set("tanggal_surat", e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="pengirim_penerima" className={labelClass}>
                  {label[tab].pihak}
                </label>
                <input
                  id="pengirim_penerima"
                  type="text"
                  maxLength={150}
                  className={inputClass}
                  value={form.pengirim_penerima}
                  disabled={saving}
                  onChange={(e) => set("pengirim_penerima", e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="subjek" className={labelClass}>
                  Perihal
                </label>
                <input
                  id="subjek"
                  type="text"
                  maxLength={150}
                  className={inputClass}
                  value={form.subjek}
                  disabled={saving}
                  onChange={(e) => set("subjek", e.target.value)}
                />
              </div>
              <div className="md:col-span-2">
                <label htmlFor="keterangan" className={labelClass}>
                  Keterangan
                </label>
                <input
                  id="keterangan"
                  type="text"
                  maxLength={150}
                  className={inputClass}
                  value={form.keterangan}
                  disabled={saving}
                  onChange={(e) => set("keterangan", e.target.value)}
                />
              </div>
            </div>
            <div className="mt-5 flex gap-2 border-t border-zinc-200 pt-4">
              <button type="submit" disabled={saving} className={btnPrimary}>
                {saving ? "Menyimpan..." : editingId !== null ? "Simpan Perubahan" : "Simpan Surat"}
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
              <h2 className="text-lg font-bold text-black">Daftar {label[tab].tab}</h2>
              <p className="mt-1 text-xs text-zinc-500">
                Menampilkan {rows.length} dari {daftar.meta?.total ?? 0} surat.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <form onSubmit={handleSearch} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Cari nomor / pihak / perihal..."
                  className={`${inputClass} sm:w-60`}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <button type="submit" className={btnDark}>
                  Cari
                </button>
              </form>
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

          <div className={`overflow-x-auto transition-opacity ${daftar.loading ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[900px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={`${th} w-14 text-center`}>No</th>
                  <th className={th}>Nomor Surat</th>
                  <th className={th}>Tanggal</th>
                  <th className={th}>{label[tab].pihak}</th>
                  <th className={th}>Perihal</th>
                  <th className={th}>Keterangan</th>
                  <th className={th}>Pencatat</th>
                  <th className={`${th} w-32 text-center`}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s, i) => (
                  <tr key={s.id_log_surat} className="hover:bg-zinc-50">
                    <td className={`${td} text-center font-bold text-zinc-500`}>
                      {(page - 1) * limit + i + 1}
                    </td>
                    <td className={`${td} whitespace-nowrap font-semibold`}>{s.nomor_surat}</td>
                    <td className={`${td} whitespace-nowrap`}>{formatTanggal(s.tanggal_surat)}</td>
                    <td className={td}>{s.pengirim_penerima ?? "-"}</td>
                    <td className={td}>{s.subjek ?? "-"}</td>
                    <td className={`${td} italic text-zinc-500`}>{s.keterangan ?? "-"}</td>
                    <td className={`${td} text-xs text-zinc-600`}>{s.pencatat ?? "-"}</td>
                    <td className={td}>
                      <div className="flex justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(s)}
                          className={`${btnSmall} bg-zinc-800 hover:bg-black`}
                        >
                          Edit
                        </button>
                        {isNotaris && (
                          <button
                            type="button"
                            onClick={() => handleDelete(s)}
                            className={`${btnSmall} bg-zinc-500 hover:bg-zinc-600`}
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!daftar.loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className={`${td} py-10 text-center text-zinc-500`}>
                      {daftar.error ?? `Belum ada ${label[tab].tab.toLowerCase()} yang sesuai.`}
                    </td>
                  </tr>
                )}
                {daftar.loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className={`${td} py-10 text-center text-zinc-500`}>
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
