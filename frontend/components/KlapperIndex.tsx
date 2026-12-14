"use client";

import Link from "next/link";
import React, { useState } from "react";
import { unduh } from "@/lib/api";
import { buatUrl, useApi } from "@/lib/useApi";
import { useMe } from "@/lib/useMe";
import { TAHUN, formatTanggal, pesanError } from "@/lib/format";
import { btnDark, btnPrimary, btnSecondary, inputClass, selectClass, td, th } from "@/lib/ui";
import { Card, NoticeBar, Pagination, type Notice } from "@/components/common";

const LIMIT_AWAL = 10;
const ABJAD = ["Semua", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), "#"];

export interface KlapperKolom {
  key: string;
  label: string;
  tipe?: "tanggal";
}

export interface KlapperConfig {
  jenis: "akta" | "legalisasi";
  pk: string;
  judul: string;
  deskripsi: string;
  kolom: KlapperKolom[];
  sumberHref: string;
  sumberLabel: string;
  sumberCatatan: string;
  // Nama jenis laporan di backend (untuk tombol PDF/Excel).
  exportSlug: string;
}

type Baris = Record<string, string | number | null>;
type HurufCount = { huruf: string; jumlah: number };

export default function KlapperIndex({ config }: { config: KlapperConfig }) {
  const me = useMe();
  const isNotaris = me?.peran === "Notaris";
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(LIMIT_AWAL);
  const [tahunExport, setTahunExport] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [huruf, setHuruf] = useState("Semua");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const daftar = useApi<Baris[]>(
    buatUrl(`klapper/${config.jenis}`, {
      page,
      limit,
      huruf: huruf === "Semua" ? undefined : huruf,
      q: searchQuery,
    })
  );
  const perHuruf = useApi<HurufCount[]>(`klapper/${config.jenis}/huruf`);

  const rows = daftar.data ?? [];
  const jumlahMap = new Map((perHuruf.data ?? []).map((h) => [h.huruf, h.jumlah]));
  const jumlahSemua = (perHuruf.data ?? []).reduce((total, h) => total + h.jumlah, 0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
    setPage(1);
  };

  const handleDownload = async (format: "pdf" | "xlsx") => {
    // Tanpa pilihan tahun: pakai tahun berjalan.
    const tahun = tahunExport || String(new Date().getFullYear());
    try {
      await unduh(
        buatUrl("laporan/export", { jenis_buku: config.exportSlug, tahun, format }),
        `${config.exportSlug}.${format}`
      );
      setNotice({ tipe: "ok", teks: `Laporan ${config.judul} tahun ${tahun} diunduh sebagai ${format.toUpperCase()}.` });
    } catch (err) {
      setNotice({ tipe: "error", teks: `${pesanError(err)} (tahun ${tahun})` });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleReset = () => {
    setSearchInput("");
    setSearchQuery("");
    setHuruf("Semua");
    setPage(1);
  };

  return (
    <div className="space-y-6 text-zinc-900">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-black sm:text-3xl">{config.judul}</h1>
        <p className="mt-1 max-w-3xl text-sm text-zinc-500">{config.deskripsi}</p>
      </div>

      <NoticeBar notice={notice} onClose={() => setNotice(null)} />

      <div className="flex flex-col gap-3 border border-zinc-300 bg-white p-4 text-sm text-zinc-700 sm:flex-row sm:items-center sm:justify-between">
        <span>{config.sumberCatatan}</span>
        <Link href={config.sumberHref} className={`${btnPrimary} shrink-0`}>
          {config.sumberLabel}
        </Link>
      </div>

      <Card>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-zinc-600">
          Pilih indeks huruf awal (klapper):
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {ABJAD.map((h) => {
            const aktif = huruf === h;
            const jumlah = h === "Semua" ? jumlahSemua : (jumlahMap.get(h) ?? 0);
            return (
              <button
                key={h}
                type="button"
                title={`${jumlah} catatan`}
                onClick={() => {
                  setHuruf(h);
                  setPage(1);
                }}
                className={`min-w-[36px] cursor-pointer border px-3 py-1.5 text-center text-xs font-bold transition ${
                  aktif
                    ? "border-zinc-900 bg-zinc-900 text-white"
                    : jumlah > 0 || h === "Semua"
                      ? "border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100"
                      : "border-zinc-200 bg-white text-zinc-400 hover:bg-zinc-50"
                }`}
              >
                {h}
                {jumlah > 0 && <span className="ml-1 text-[10px] font-semibold opacity-70">{jumlah}</span>}
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <div className="mb-4 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold text-black">
              Daftar {config.judul} {huruf !== "Semua" ? `- Abjad ${huruf}` : ""}
            </h2>
            <span className="mt-0.5 block text-xs text-zinc-500">
              Menampilkan {rows.length} dari {daftar.meta?.total ?? 0} catatan.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="text"
                placeholder="Cari nama penghadap..."
                className={`${inputClass} sm:w-60`}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              <button type="submit" className={btnDark}>
                Cari
              </button>
            </form>
            {(searchQuery || huruf !== "Semua") && (
              <button type="button" onClick={handleReset} className={btnSecondary}>
                Reset
              </button>
            )}
            {isNotaris && (
              <>
                <select
                  aria-label="Tahun laporan"
                  className={selectClass}
                  value={tahunExport}
                  onChange={(e) => setTahunExport(e.target.value)}
                >
                  <option value="">Tahun ini</option>
                  {TAHUN.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={() => handleDownload("pdf")} className={btnDark}>
                  PDF
                </button>
                <button type="button" onClick={() => handleDownload("xlsx")} className={btnDark}>
                  Excel
                </button>
              </>
            )}
          </div>
        </div>

        <div className={`overflow-x-auto transition-opacity ${daftar.loading ? "opacity-60" : ""}`}>
          <table className="w-full min-w-[800px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={`${th} w-16 text-center`}>No</th>
                {config.kolom.map((k) => (
                  <th key={k.key} className={th}>
                    {k.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={String(row[config.pk])} className="hover:bg-zinc-50">
                  <td className={`${td} text-center font-bold text-zinc-500`}>
                    {(page - 1) * limit + i + 1}
                  </td>
                  {config.kolom.map((k, ki) => (
                    <td
                      key={k.key}
                      className={`${td} ${ki === 0 ? "font-semibold" : ""} ${k.tipe === "tanggal" ? "whitespace-nowrap" : ""}`}
                    >
                      {k.tipe === "tanggal"
                        ? formatTanggal(row[k.key] as string | null)
                        : (row[k.key] ?? "-")}
                    </td>
                  ))}
                </tr>
              ))}
              {!daftar.loading && rows.length === 0 && (
                <tr>
                  <td colSpan={config.kolom.length + 1} className={`${td} py-10 text-center text-zinc-500`}>
                    {daftar.error ?? "Belum ada catatan klapper yang sesuai."}
                  </td>
                </tr>
              )}
              {daftar.loading && rows.length === 0 && (
                <tr>
                  <td colSpan={config.kolom.length + 1} className={`${td} py-10 text-center text-zinc-500`}>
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
    </div>
  );
}
