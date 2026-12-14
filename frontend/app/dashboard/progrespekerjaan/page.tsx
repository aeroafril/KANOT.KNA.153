"use client";

import React, { useState } from "react";
import { api, unduh } from "@/lib/api";
import { buatUrl, useApi } from "@/lib/useApi";
import { useMe } from "@/lib/useMe";
import { formatTanggal, formatWaktu, pesanError } from "@/lib/format";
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
const STATUS = ["Diproses", "Ditunda", "Selesai", "Dibatalkan"] as const;
const FILTER_STATUS = [
  { value: "semua", label: "Semua Status" },
  { value: "aktif", label: "Aktif (belum selesai)" },
  { value: "selesai", label: "Selesai" },
  { value: "Diproses", label: "Diproses" },
  { value: "Ditunda", label: "Ditunda" },
  { value: "Dibatalkan", label: "Dibatalkan" },
];

type Berkas = {
  progres_id: number;
  nama_client: string;
  jenis_layanan: string;
  tahap_saat_ini: string | null;
  status: string;
  persentase_progres: number;
  tanggal_mulai: string | null;
  tanggal_target: string | null;
  tanggal_selesai: string | null;
  catatan: string | null;
  pic_nama: string | null;
  terlambat: boolean;
  total_syarat: number;
  syarat_terpenuhi: number;
  riwayat_masuk: { nama_syarat: string; masuk_pada: string; oleh: string | null }[];
};

type ItemChecklist = {
  id_checklist: number;
  nama_syarat: string;
  terpenuhi: boolean;
  diperbarui_pada: string | null;
  diperbarui_oleh: string | null;
};
type DetailBerkas = Berkas & {
  checklist: ItemChecklist[];
  ringkasan_checklist: { total: number; terpenuhi: number };
};
type Templat = {
  id_template: number;
  jenis_layanan: string;
  nama_syarat: string;
  urutan: number;
  aktif: boolean;
};

const badgeStatus: Record<string, string> = {
  Diproses: "border-zinc-400 bg-zinc-200 text-zinc-900",
  Ditunda: "border-zinc-400 bg-white text-zinc-700",
  Selesai: "border-zinc-900 bg-zinc-900 text-white",
  Dibatalkan: "border-zinc-300 bg-white text-zinc-500 line-through",
};

function Bar({ persen }: { persen: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-24 bg-zinc-200">
        <div className="h-2 bg-zinc-900" style={{ width: `${Math.min(100, Math.max(0, persen))}%` }} />
      </div>
      <span className="text-xs font-semibold text-zinc-700">{persen}%</span>
    </div>
  );
}

function DetailForm({
  data,
  onChanged,
  onClose,
  setNotice,
}: {
  data: DetailBerkas;
  onChanged: () => void;
  onClose: () => void;
  setNotice: (n: Notice | null) => void;
}) {
  const [tahap, setTahap] = useState(data.tahap_saat_ini ?? "");
  const [status, setStatus] = useState(data.status);
  const [target, setTarget] = useState(data.tanggal_target ? data.tanggal_target.slice(0, 10) : "");
  const [catatan, setCatatan] = useState(data.catatan ?? "");
  const [itemBaru, setItemBaru] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSimpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api(`progres/${data.progres_id}`, {
        method: "PATCH",
        json: { tahap_saat_ini: tahap.trim(), status, tanggal_target: target, catatan: catatan.trim() },
      });
      setNotice({ tipe: "ok", teks: "Berkas berhasil diperbarui." });
      onChanged();
    } catch (err) {
      setError(pesanError(err));
    } finally {
      setSaving(false);
    }
  };

  const jalankan = async (aksi: () => Promise<unknown>) => {
    setError("");
    try {
      await aksi();
      onChanged();
    } catch (err) {
      setError(pesanError(err));
    }
  };

  const handleSinkron = async () => {
    setError("");
    try {
      const res = await api(`progres/${data.progres_id}/checklist/sinkron`, { method: "POST" });
      setNotice({ tipe: "ok", teks: res.message });
      onChanged();
    } catch (err) {
      setError(pesanError(err));
    }
  };

  const handleTambahItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemBaru.trim()) return;
    await jalankan(async () => {
      await api(`progres/${data.progres_id}/checklist`, {
        method: "POST",
        json: { nama_syarat: itemBaru.trim() },
      });
      setItemBaru("");
    });
  };

  // Berkas yang sudah masuk, terbaru di atas.
  const masuk = data.checklist
    .filter((item) => item.terpenuhi)
    .sort(
      (a, b) =>
        new Date(b.diperbarui_pada ?? 0).getTime() - new Date(a.diperbarui_pada ?? 0).getTime()
    );

  return (
    <div className="space-y-6">
      <FormError pesan={error} />

      <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div>
          <p className="text-xs text-zinc-500">Jenis Layanan</p>
          <p className="font-semibold">{data.jenis_layanan}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">PIC</p>
          <p className="font-semibold">{data.pic_nama ?? "-"}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">Mulai</p>
          <p className="font-semibold">{formatTanggal(data.tanggal_mulai)}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-500">Selesai</p>
          <p className="font-semibold">{formatTanggal(data.tanggal_selesai)}</p>
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-bold text-black">
            Checklist Persyaratan ({data.ringkasan_checklist.terpenuhi}/{data.ringkasan_checklist.total})
          </h3>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSinkron}
              className={`${btnSmall} bg-zinc-700 hover:bg-zinc-800`}
              title="Tambahkan persyaratan dari templat yang belum ada pada checklist ini"
            >
              Sinkronkan dengan Templat
            </button>
            <Bar persen={data.persentase_progres} />
          </div>
        </div>
        <ul className="divide-y divide-zinc-200 border border-zinc-300">
          {data.checklist.map((item) => (
            <li key={item.id_checklist} className="flex items-center justify-between gap-3 px-3 py-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-zinc-900"
                  checked={item.terpenuhi}
                  onChange={(e) =>
                    jalankan(() =>
                      api(`progres/${data.progres_id}/checklist/${item.id_checklist}`, {
                        method: "PATCH",
                        json: { terpenuhi: e.target.checked },
                      })
                    )
                  }
                />
                <span>
                  <span className={item.terpenuhi ? "text-zinc-500 line-through" : ""}>{item.nama_syarat}</span>
                  <span className="mt-0.5 block text-xs text-zinc-500">
                    {item.terpenuhi
                      ? `Masuk ${formatWaktu(item.diperbarui_pada)}${item.diperbarui_oleh ? ` · diterima ${item.diperbarui_oleh}` : ""}`
                      : "Belum masuk"}
                  </span>
                </span>
              </label>
              <button
                type="button"
                onClick={() => {
                  if (!window.confirm(`Hapus persyaratan "${item.nama_syarat}"?`)) return;
                  jalankan(() =>
                    api(`progres/${data.progres_id}/checklist/${item.id_checklist}`, { method: "DELETE" })
                  );
                }}
                className={`${btnSmall} bg-zinc-500 hover:bg-zinc-600`}
              >
                Hapus
              </button>
            </li>
          ))}
          {data.checklist.length === 0 && (
            <li className="px-3 py-4 text-center text-sm text-zinc-500">Belum ada persyaratan.</li>
          )}
        </ul>
        <form onSubmit={handleTambahItem} className="mt-2 flex gap-2">
          <input
            type="text"
            maxLength={150}
            placeholder="Tambah persyaratan..."
            className={inputClass}
            value={itemBaru}
            onChange={(e) => setItemBaru(e.target.value)}
          />
          <button type="submit" className={btnDark}>
            Tambah
          </button>
        </form>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-black">Riwayat Berkas Masuk</h3>
        {masuk.length === 0 ? (
          <p className="border border-zinc-300 px-3 py-4 text-center text-sm text-zinc-500">
            Belum ada berkas yang masuk.
          </p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className={th}>Berkas</th>
                <th className={th}>Tanggal &amp; Jam Masuk</th>
                <th className={th}>Diterima Oleh</th>
              </tr>
            </thead>
            <tbody>
              {masuk.map((item) => (
                <tr key={item.id_checklist}>
                  <td className={`${td} font-semibold`}>{item.nama_syarat}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatWaktu(item.diperbarui_pada)}</td>
                  <td className={td}>{item.diperbarui_oleh ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <form onSubmit={handleSimpan} className="grid grid-cols-1 gap-4 border-t border-zinc-200 pt-4 sm:grid-cols-2">
        <div>
          <label htmlFor="d_tahap" className={labelClass}>
            Tahap Saat Ini
          </label>
          <input
            id="d_tahap"
            type="text"
            maxLength={100}
            className={inputClass}
            value={tahap}
            disabled={saving}
            onChange={(e) => setTahap(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="d_status" className={labelClass}>
            Status
          </label>
          <select
            id="d_status"
            className={`${inputClass} h-[42px]`}
            value={status}
            disabled={saving}
            onChange={(e) => setStatus(e.target.value)}
          >
            {STATUS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="d_target" className={labelClass}>
            Tanggal Target
          </label>
          <input
            id="d_target"
            type="date"
            className={inputClass}
            value={target}
            disabled={saving}
            onChange={(e) => setTarget(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="d_catatan" className={labelClass}>
            Catatan
          </label>
          <input
            id="d_catatan"
            type="text"
            maxLength={255}
            className={inputClass}
            value={catatan}
            disabled={saving}
            onChange={(e) => setCatatan(e.target.value)}
          />
        </div>
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" disabled={saving} className={btnPrimary}>
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
          <button type="button" onClick={onClose} className={btnSecondary}>
            Tutup
          </button>
        </div>
      </form>
    </div>
  );
}

function TemplatPanel({ setNotice }: { setNotice: (n: Notice | null) => void }) {
  const [tick, setTick] = useState(0);
  const daftar = useApi<Templat[]>("progres/template", tick);
  const [jenis, setJenis] = useState("");
  const [daftarSyarat, setDaftarSyarat] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleTambah = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const baris = daftarSyarat
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!jenis.trim() || baris.length === 0) {
      setError("Jenis layanan dan minimal satu persyaratan wajib diisi.");
      return;
    }

    const sudah = (daftar.data ?? []).filter(
      (t) => t.jenis_layanan.toLowerCase() === jenis.trim().toLowerCase()
    );
    const ada = new Set(sudah.map((t) => t.nama_syarat.toLowerCase()));
    const baru = baris.filter((nama) => !ada.has(nama.toLowerCase()));
    if (baru.length === 0) {
      setError("Semua persyaratan tersebut sudah ada pada templat ini.");
      return;
    }

    let urut = sudah.reduce((maks, t) => Math.max(maks, t.urutan), 0);
    let berhasil = 0;
    setSaving(true);
    try {
      for (const nama of baru) {
        urut += 1;
        await api("progres/template", {
          method: "POST",
          json: { jenis_layanan: jenis.trim(), nama_syarat: nama, urutan: urut },
        });
        berhasil += 1;
      }
      setDaftarSyarat("");
      setNotice({
        tipe: "ok",
        teks: `${berhasil} persyaratan ditambahkan ke templat ${jenis.trim()}.`,
      });
    } catch (err) {
      setError(`${pesanError(err)} (${berhasil} dari ${baru.length} berhasil ditambahkan)`);
    } finally {
      setSaving(false);
      setTick((t) => t + 1);
    }
  };

  const aksi = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      setTick((t) => t + 1);
    } catch (err) {
      setNotice({ tipe: "error", teks: pesanError(err) });
    }
  };

  const kelompok = new Map<string, Templat[]>();
  for (const t of daftar.data ?? []) {
    kelompok.set(t.jenis_layanan, [...(kelompok.get(t.jenis_layanan) ?? []), t]);
  }

  return (
    <Card>
      <h2 className="text-lg font-bold text-black">Templat Persyaratan</h2>
      <p className="mb-4 mt-1 text-xs text-zinc-500">
        Persyaratan di sini otomatis menjadi checklist saat berkas baru dengan jenis layanan yang sama dibuat.
      </p>
      <FormError pesan={error} />
      <form onSubmit={handleTambah} className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <input
            type="text"
            list="jenis-layanan-templat"
            maxLength={100}
            placeholder="Jenis layanan (pilih / ketik baru)"
            className={inputClass}
            value={jenis}
            onChange={(e) => setJenis(e.target.value)}
          />
          <datalist id="jenis-layanan-templat">
            {Array.from(kelompok.keys()).map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
        </div>
        <textarea
          rows={4}
          placeholder={"Satu persyaratan per baris, contoh:\nKTP\nNPWP\nKartu Keluarga"}
          className={`${inputClass} sm:col-span-1`}
          value={daftarSyarat}
          onChange={(e) => setDaftarSyarat(e.target.value)}
        />
        <button type="submit" disabled={saving} className={`${btnPrimary} sm:self-start`}>
          {saving ? "Menyimpan..." : "Tambah Semua"}
        </button>
      </form>

      {daftar.error && <p className="text-sm text-zinc-700">{daftar.error}</p>}
      {kelompok.size === 0 && !daftar.loading && !daftar.error && (
        <p className="text-sm text-zinc-500">Belum ada templat persyaratan.</p>
      )}
      <div className="space-y-4">
        {Array.from(kelompok.entries()).map(([layanan, items]) => (
          <div key={layanan}>
            <h3 className="mb-1 text-sm font-bold text-black">{layanan}</h3>
            <ul className="divide-y divide-zinc-200 border border-zinc-300">
              {items.map((t) => (
                <li key={t.id_template} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <span className={t.aktif ? "" : "text-zinc-400 line-through"}>
                    {t.urutan}. {t.nama_syarat}
                  </span>
                  <span className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        aksi(() =>
                          api(`progres/template/${t.id_template}`, {
                            method: "PATCH",
                            json: { aktif: !t.aktif },
                          })
                        )
                      }
                      className={`${btnSmall} bg-zinc-700 hover:bg-zinc-800`}
                    >
                      {t.aktif ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!window.confirm(`Hapus templat "${t.nama_syarat}"?`)) return;
                        aksi(() => api(`progres/template/${t.id_template}`, { method: "DELETE" }));
                      }}
                      className={`${btnSmall} bg-zinc-500 hover:bg-zinc-600`}
                    >
                      Hapus
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function ProgresPekerjaan() {
  const me = useMe();
  const isNotaris = me?.peran === "Notaris";

  const [tick, setTick] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(LIMIT_AWAL);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [hanyaTerlambat, setHanyaTerlambat] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [showTemplat, setShowTemplat] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [namaClient, setNamaClient] = useState("");
  const [jenisLayanan, setJenisLayanan] = useState("");
  const [jenisManual, setJenisManual] = useState(false);
  const [tahap, setTahap] = useState("");
  const [target, setTarget] = useState("");
  const [catatan, setCatatan] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const daftar = useApi<Berkas[]>(
    buatUrl("progres", {
      page,
      limit,
      status: filterStatus,
      q: searchQuery,
      terlambat: hanyaTerlambat ? "true" : undefined,
    }),
    tick
  );
  const jenisList = useApi<string[]>("progres/jenis-layanan", tick);
  const pratinjau = useApi<Templat[]>(
    showForm && jenisLayanan.trim()
      ? buatUrl("progres/template", { jenis_layanan: jenisLayanan.trim(), aktif: "true" })
      : null
  );
  const detail = useApi<DetailBerkas>(detailId !== null ? `progres/${detailId}` : null, tick);

  const rows = daftar.data ?? [];
  const refresh = () => setTick((t) => t + 1);

  const handleDelete = async (b: Berkas) => {
    const pesan = `Hapus berkas "${b.nama_client}" (${b.jenis_layanan}) beserta seluruh checklistnya? Tindakan ini dicatat pada riwayat aktivitas dan tidak dapat dibatalkan.`;
    if (!window.confirm(pesan)) return;
    try {
      await api(`progres/${b.progres_id}`, { method: "DELETE" });
      if (detailId === b.progres_id) setDetailId(null);
      setNotice({ tipe: "ok", teks: "Berkas berhasil dihapus." });
      refresh();
    } catch (err) {
      setNotice({ tipe: "error", teks: pesanError(err) });
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setNamaClient("");
    setJenisLayanan("");
    setJenisManual(false);
    setTahap("");
    setTarget("");
    setCatatan("");
    setFormError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!namaClient.trim() || !jenisLayanan.trim()) {
      setFormError("Nama klien dan jenis layanan wajib diisi.");
      return;
    }
    const body: Record<string, string> = {
      nama_client: namaClient.trim(),
      jenis_layanan: jenisLayanan.trim(),
    };
    if (tahap.trim()) body.tahap_saat_ini = tahap.trim();
    if (target) body.tanggal_target = target;
    if (catatan.trim()) body.catatan = catatan.trim();

    setSaving(true);
    try {
      const res = await api<DetailBerkas>("progres", { method: "POST", json: body });
      setNotice({
        tipe: "ok",
        teks: `Berkas didaftarkan dengan ${res.data.checklist?.length ?? 0} persyaratan dari templat.`,
      });
      resetForm();
      setPage(1);
      refresh();
    } catch (err) {
      setFormError(pesanError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (format: "pdf" | "xlsx") => {
    // Berkas dikelompokkan menurut tanggal mulai; diunduh untuk seluruh tahun berjalan.
    const tahun = String(new Date().getFullYear());
    try {
      await unduh(buatUrl("laporan/export", { jenis_buku: "progres", tahun, format }), `progres.${format}`);
      setNotice({ tipe: "ok", teks: `Laporan Progres Pekerjaan tahun ${tahun} diunduh sebagai ${format.toUpperCase()}.` });
    } catch (err) {
      setNotice({ tipe: "error", teks: `${pesanError(err)} (tahun ${tahun}).` });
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
    setFilterStatus("semua");
    setHanyaTerlambat(false);
    setPage(1);
  };

  const filterAktif = searchQuery || filterStatus !== "semua" || hanyaTerlambat;

  return (
    <div className="space-y-6 text-zinc-900">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-black sm:text-3xl">Buku Progres Pekerjaan</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-500">
          Pantau dan kelola berkas persyaratan, riwayat aktivitas, serta progres penyelesaian berkas klien.
        </p>
      </div>

      <NoticeBar notice={notice} onClose={() => setNotice(null)} />

      {!showForm && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setShowForm(true);
            }}
            className={btnPrimary}
          >
            + Tambah Berkas Baru
          </button>
          {isNotaris && (
            <button type="button" onClick={() => setShowTemplat((v) => !v)} className={btnSecondary}>
              {showTemplat ? "Sembunyikan Templat" : "Templat Persyaratan"}
            </button>
          )}
        </div>
      )}

      {showForm && (
        <Card>
          <h2 className="mb-5 text-lg font-bold text-black">Tambah Berkas Baru</h2>
          <FormError pesan={formError} />
          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label htmlFor="p_nama" className={labelClass}>
                  Nama Klien <span className="text-zinc-500">*</span>
                </label>
                <input
                  id="p_nama"
                  type="text"
                  maxLength={150}
                  className={inputClass}
                  value={namaClient}
                  disabled={saving}
                  onChange={(e) => setNamaClient(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="p_layanan" className={labelClass}>
                  Jenis Layanan <span className="text-zinc-500">*</span>
                </label>
                {(jenisList.data ?? []).length > 0 && !jenisManual ? (
                  <select
                    id="p_layanan"
                    className={`${inputClass} h-[42px]`}
                    value={jenisLayanan}
                    disabled={saving}
                    onChange={(e) => {
                      if (e.target.value === "__manual") {
                        setJenisManual(true);
                        setJenisLayanan("");
                      } else {
                        setJenisLayanan(e.target.value);
                      }
                    }}
                  >
                    <option value="">— Pilih jenis layanan —</option>
                    {(jenisList.data ?? []).map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                    <option value="__manual">Lainnya (ketik manual)...</option>
                  </select>
                ) : (
                  <div className="flex gap-2">
                    <input
                      id="p_layanan"
                      type="text"
                      maxLength={100}
                      placeholder="Contoh: Pendirian PT"
                      className={inputClass}
                      value={jenisLayanan}
                      disabled={saving}
                      onChange={(e) => setJenisLayanan(e.target.value)}
                    />
                    {(jenisList.data ?? []).length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setJenisManual(false);
                          setJenisLayanan("");
                        }}
                        className={btnSecondary}
                      >
                        Pilih
                      </button>
                    )}
                  </div>
                )}
              </div>
              {jenisLayanan.trim() && (
                <div className="border border-zinc-300 bg-zinc-50 p-3 text-sm sm:col-span-2 lg:col-span-3">
                  <p className="font-semibold text-black">Persyaratan otomatis dari Templat</p>
                  {pratinjau.loading && !pratinjau.data ? (
                    <p className="mt-1 text-xs text-zinc-500">Memuat templat...</p>
                  ) : (pratinjau.data ?? []).length > 0 ? (
                    <>
                      <ol className="mt-1 list-decimal pl-5 text-zinc-700">
                        {(pratinjau.data ?? []).map((t) => (
                          <li key={t.id_template}>{t.nama_syarat}</li>
                        ))}
                      </ol>
                      <p className="mt-1 text-xs text-zinc-500">
                        {(pratinjau.data ?? []).length} persyaratan ini otomatis menjadi checklist saat berkas disimpan.
                      </p>
                    </>
                  ) : (
                    <p className="mt-1 text-xs text-zinc-500">
                      Belum ada templat untuk jenis layanan ini. Atur lewat tombol &quot;Templat Persyaratan&quot;
                      agar checklist terisi otomatis.
                    </p>
                  )}
                </div>
              )}
              <div>
                <label htmlFor="p_tahap" className={labelClass}>
                  Tahap Saat Ini
                </label>
                <input
                  id="p_tahap"
                  type="text"
                  maxLength={100}
                  className={inputClass}
                  value={tahap}
                  disabled={saving}
                  onChange={(e) => setTahap(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="p_target" className={labelClass}>
                  Tanggal Target
                </label>
                <input
                  id="p_target"
                  type="date"
                  className={inputClass}
                  value={target}
                  disabled={saving}
                  onChange={(e) => setTarget(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="p_catatan" className={labelClass}>
                  Catatan
                </label>
                <input
                  id="p_catatan"
                  type="text"
                  maxLength={255}
                  className={inputClass}
                  value={catatan}
                  disabled={saving}
                  onChange={(e) => setCatatan(e.target.value)}
                />
              </div>
            </div>
            <div className="mt-5 flex gap-2 border-t border-zinc-200 pt-4">
              <button type="submit" disabled={saving} className={btnPrimary}>
                {saving ? "Menyimpan..." : "Simpan Berkas"}
              </button>
              <button type="button" onClick={resetForm} disabled={saving} className={btnSecondary}>
                Batal
              </button>
            </div>
          </form>
        </Card>
      )}

      {showTemplat && isNotaris && <TemplatPanel setNotice={setNotice} />}

      {detailId !== null && (
        <Card>
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-black">
                Detail Berkas{detail.data ? `: ${detail.data.nama_client}` : ""}
              </h2>
              {detail.loading && !detail.data && <p className="text-xs text-zinc-500">Memuat detail...</p>}
            </div>
            <button type="button" onClick={() => setDetailId(null)} className={btnSecondary}>
              Tutup
            </button>
          </div>
          {detail.error && <p className="text-sm text-zinc-700">{detail.error}</p>}
          {detail.data && detail.data.progres_id === detailId && (
            <DetailForm
              key={detail.data.progres_id}
              data={detail.data}
              onChanged={refresh}
              onClose={() => setDetailId(null)}
              setNotice={setNotice}
            />
          )}
        </Card>
      )}

      {!showForm && (
        <Card>
          <div className="mb-4 flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="text-lg font-bold text-black">Daftar Progres Pekerjaan</h2>
              <p className="mt-1 text-xs text-zinc-500">
                Total berkas dipantau: {daftar.meta?.total ?? 0} baris.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <form onSubmit={handleSearch} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Cari klien / layanan..."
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
                {FILTER_STATUS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-zinc-900"
                  checked={hanyaTerlambat}
                  onChange={(e) => {
                    setHanyaTerlambat(e.target.checked);
                    setPage(1);
                  }}
                />
                Terlambat saja
              </label>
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
                    title="Unduh laporan PDF (tahun berjalan)"
                  >
                    PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload("xlsx")}
                    className={btnDark}
                    title="Unduh laporan Excel (tahun berjalan)"
                  >
                    Excel
                  </button>
                </>
              )}
            </div>
          </div>

          <div className={`overflow-x-auto transition-opacity ${daftar.loading ? "opacity-60" : ""}`}>
            <table className="w-full min-w-[1240px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={`${th} w-14 text-center`}>No</th>
                  <th className={th}>Nama Klien</th>
                  <th className={th}>Jenis Layanan</th>
                  <th className={th}>Tahap</th>
                  <th className={th}>PIC</th>
                  <th className={th}>Target</th>
                  <th className={th}>Progres</th>
                  <th className={th}>Riwayat Berkas Masuk</th>
                  <th className={th}>Status</th>
                  <th className={`${th} w-36 text-center`}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b, i) => (
                  <tr key={b.progres_id} className="hover:bg-zinc-50">
                    <td className={`${td} text-center font-bold text-zinc-500`}>
                      {(page - 1) * limit + i + 1}
                    </td>
                    <td className={`${td} font-semibold`}>{b.nama_client}</td>
                    <td className={td}>{b.jenis_layanan}</td>
                    <td className={td}>{b.tahap_saat_ini ?? "-"}</td>
                    <td className={td}>{b.pic_nama ?? "-"}</td>
                    <td className={`${td} whitespace-nowrap`}>
                      {formatTanggal(b.tanggal_target)}
                      {b.terlambat && (
                        <span className="ml-2 border border-zinc-900 px-1.5 py-0.5 text-[10px] font-bold text-zinc-900">
                          TERLAMBAT
                        </span>
                      )}
                    </td>
                    <td className={td}>
                      <Bar persen={b.persentase_progres} />
                    </td>
                    <td className={`${td} min-w-[220px]`}>
                      <p className="text-xs font-semibold text-black">
                        {b.syarat_terpenuhi}/{b.total_syarat} berkas masuk
                      </p>
                      {(b.riwayat_masuk ?? []).slice(0, 3).map((r, idx) => (
                        <p key={`${r.nama_syarat}-${idx}`} className="text-xs text-zinc-600">
                          {r.nama_syarat} · {formatWaktu(r.masuk_pada)}
                        </p>
                      ))}
                      {(b.riwayat_masuk ?? []).length > 3 && (
                        <p className="text-xs text-zinc-400">+{b.riwayat_masuk.length - 3} lainnya (lihat Detail)</p>
                      )}
                      {(b.riwayat_masuk ?? []).length === 0 && (
                        <p className="text-xs text-zinc-400">Belum ada berkas masuk</p>
                      )}
                    </td>
                    <td className={td}>
                      <span className={`border px-2 py-1 text-xs font-bold ${badgeStatus[b.status] ?? ""}`}>
                        {b.status}
                      </span>
                    </td>
                    <td className={td}>
                      <div className="flex justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setNotice(null);
                            setDetailId(b.progres_id);
                          }}
                          className={`${btnSmall} bg-zinc-800 hover:bg-black`}
                        >
                          Detail
                        </button>
                        {isNotaris && (
                          <button
                            type="button"
                            onClick={() => handleDelete(b)}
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
                    <td colSpan={10} className={`${td} py-10 text-center text-zinc-500`}>
                      {daftar.error ?? "Belum ada berkas yang sesuai."}
                    </td>
                  </tr>
                )}
                {daftar.loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={10} className={`${td} py-10 text-center text-zinc-500`}>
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