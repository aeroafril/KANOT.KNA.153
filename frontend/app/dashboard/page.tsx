"use client";

import Link from "next/link";
import { useState } from "react";
import { buatUrl, useApi } from "@/lib/useApi";
import { useMe } from "@/lib/useMe";
import { BULAN, BULAN_OPSI, TAHUN, formatJam, formatTanggal } from "@/lib/format";
import { btnSecondary, cardClass, selectClass } from "@/lib/ui";

type IconName = "book" | "progress" | "mail" | "folder" | "users" | "calendar";

const ICONS: Record<IconName, string[]> = {
  book: [
    "M4 19.5A2.5 2.5 0 0 1 6.5 17H20",
    "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z",
  ],
  progress: ["M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "M9 9h6", "M9 13h6", "M9 17h6"],
  mail: ["M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z", "M22 6l-10 7L2 6"],
  folder: ["M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"],
  users: [
    "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2",
    "M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
    "M23 21v-2a4 4 0 0 0-3-3.87",
    "M16 3.13a4 4 0 0 1 0 7.75",
  ],
  calendar: ["M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "M16 2v4", "M8 2v4", "M3 10h18"],
};

function Icon({
  name,
  className = "h-5 w-5",
  strokeWidth = 2,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

const quickCards = [
  {
    href: "/dashboard/bukutamu",
    icon: "users" as IconName,
    title: "Buku Tamu Klien",
    desc: "Registrasi kedatangan tamu, konsultasi awal, dan pencatatan keperluan kunjungan klien.",
    cta: "Buka Buku Tamu",
  },
  {
    href: "/dashboard/progrespekerjaan",
    icon: "progress" as IconName,
    title: "Progres Berkas",
    desc: "Pantau kelengkapan checklist dokumen persyaratan dan progres penyelesaian berkas klien.",
    cta: "Buka Buku Progres",
  },
  {
    href: "/dashboard/daftarakta",
    icon: "folder" as IconName,
    title: "Buku Daftar Akta",
    desc: "Catat lembaran Repertorium Akta Notaris lengkap dengan nomor bulanan dan nama penghadap.",
    cta: "Buka Daftar Akta",
  },
  {
    href: "/dashboard/klapperdaftarakta",
    icon: "book" as IconName,
    title: "Klapper Abjad",
    desc: "Indeks abjad nama klien dan penghadap berdasarkan huruf awal untuk mempercepat pencarian arsip.",
    cta: "Buka Klapper Akta",
  },
  {
    href: "/dashboard/bukudaftarsurat",
    icon: "mail" as IconName,
    title: "Buku Daftar Surat",
    desc: "Registrasi persuratan kantor, kelola surat masuk dan keluar beserta perihal, asal, dan tujuannya.",
    cta: "Buka Daftar Surat",
  },
];

type Kunjungan = {
  id_buku_tamu: number;
  nama: string;
  tujuan: string | null;
  kategori: string | null;
  tanggal: string;
  jam_masuk: string | null;
  status: string;
};

type BerkasRingkas = {
  progres_id: number;
  nama_client: string;
  jenis_layanan: string;
  tanggal_target: string | null;
  persentase_progres: number;
  terlambat: boolean;
};

type DashNotaris = {
  peran: "Notaris";
  klien: {
    periode: string;
    total_klien: number;
    total_kunjungan: number;
    klien_bulan_ini: number;
    kunjungan_bulan_ini: number;
    kunjungan_hari_ini: number;
  };
  per_bulan: { bulan: string; kunjungan: number; klien: number }[];
  berkas: {
    aktif: number;
    selesai_bulan_ini: number;
    terlambat: number;
    terdekat_target: BerkasRingkas[];
  };
  tim: {
    total_aktif: number;
    online: number;
    anggota: { id_profil: number; nama: string; peran: string; inisial: string | null; online: boolean }[];
  };
  riwayat_kunjungan: Kunjungan[];
};

type DashStaf = {
  peran: "Staf";
  kunjungan_hari_ini: number;
  berkas_saya: { aktif: number; selesai_bulan_ini: number; terlambat: number };
  riwayat_kunjungan: Kunjungan[];
};

type Metrik = { title: string; value: number | string; icon: IconName; tag: string; note: string };

function inisialDari(nama: string, inisial: string | null) {
  return (
    inisial ||
    nama
      .split(/\s+/)
      .slice(0, 2)
      .map((k) => k[0]?.toUpperCase() ?? "")
      .join("") ||
    "?"
  );
}

export default function DashboardPage() {
  const me = useMe();
  // Bulan/tahun untuk kartu "Total Klien". Null = bulan berjalan.
  const [pilih, setPilih] = useState<{ bulan: string; tahun: string } | null>(null);
  const dash = useApi<DashNotaris | DashStaf>(
    buatUrl("dashboard", {
      bulan: pilih ? Number(pilih.bulan) : undefined,
      tahun: pilih?.tahun,
    })
  );
  const data = dash.data;
  const periodeAktif = data?.peran === "Notaris" ? data.klien.periode : "";
  const bulanTampil = pilih?.bulan ?? periodeAktif.slice(5, 7);
  const tahunTampil = pilih?.tahun ?? periodeAktif.slice(0, 4);
  const namaPeriode = bulanTampil ? `${BULAN[Number(bulanTampil) - 1]} ${tahunTampil}` : "";

  let metrik: Metrik[] = [];
  if (data?.peran === "Notaris") {
    metrik = [
      {
        title: "Total Klien Keseluruhan",
        value: data.klien.total_klien,
        icon: "users",
        tag: "Buku Tamu",
        note: `${data.klien.total_kunjungan} kunjungan terdaftar`,
      },
      {
        title: pilih ? `Total Klien Bulan ${namaPeriode}` : "Total Klien Bulan Ini",
        value: data.klien.klien_bulan_ini,
        icon: "calendar",
        tag: pilih ? "Periode Dipilih" : "Bulan Berjalan",
        note: pilih
          ? `${data.klien.kunjungan_bulan_ini} kunjungan pada ${namaPeriode}`
          : `${data.klien.kunjungan_bulan_ini} kunjungan, ${data.klien.kunjungan_hari_ini} hari ini`,
      },
      {
        title: "Pekerjaan Aktif Diproses",
        value: data.berkas.aktif,
        icon: "progress",
        tag: data.berkas.terlambat > 0 ? `${data.berkas.terlambat} terlambat` : "Dalam Proses",
        note: `${data.berkas.selesai_bulan_ini} selesai bulan ini`,
      },
    ];
  } else if (data?.peran === "Staf") {
    metrik = [
      {
        title: "Kunjungan Hari Ini",
        value: data.kunjungan_hari_ini,
        icon: "users",
        tag: "Buku Tamu",
        note: "dicatat oleh Anda",
      },
      {
        title: "Berkas Aktif Saya",
        value: data.berkas_saya.aktif,
        icon: "progress",
        tag: "Dalam Proses",
        note: `${data.berkas_saya.selesai_bulan_ini} selesai bulan ini`,
      },
      {
        title: "Berkas Terlambat",
        value: data.berkas_saya.terlambat,
        icon: "calendar",
        tag: "Perlu Tindak Lanjut",
        note: "melewati tanggal target",
      },
    ];
  }

  const maksKunjungan =
    data?.peran === "Notaris" ? Math.max(1, ...data.per_bulan.map((b) => b.kunjungan)) : 1;

  return (
    <div className="space-y-6 text-zinc-900">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-black sm:text-3xl">
          Halo, {me?.nama ?? "..."}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Berikut adalah ringkasan data buku tamu, kelengkapan berkas, dan aktivitas hari ini.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {quickCards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="flex flex-col justify-between border border-zinc-300 bg-white p-5 text-left transition duration-200 hover:-translate-y-1 hover:border-zinc-900 hover:shadow-lg"
          >
            <div>
              <div className="mb-2 flex items-center gap-2.5">
                <span className="inline-flex bg-zinc-900 p-1.5 text-white">
                  <Icon name={c.icon} className="h-4 w-4" strokeWidth={2.5} />
                </span>
                <h4 className="text-[15px] font-bold text-black">{c.title}</h4>
              </div>
              <p className="text-[13px] leading-relaxed text-zinc-600">{c.desc}</p>
            </div>
            <span className="mt-4 text-[13px] font-bold text-black">{c.cta} →</span>
          </Link>
        ))}
      </div>

      {dash.error && (
        <div role="alert" className="border border-zinc-500 bg-zinc-100 p-3.5 text-sm text-zinc-900">
          {dash.error}
        </div>
      )}

      {data?.peran === "Notaris" && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-zinc-700">Lihat total klien bulan:</span>
          <select
            aria-label="Bulan"
            className={selectClass}
            value={bulanTampil}
            onChange={(e) => setPilih({ bulan: e.target.value, tahun: tahunTampil })}
          >
            {BULAN_OPSI.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Tahun"
            className={selectClass}
            value={tahunTampil}
            onChange={(e) => setPilih({ bulan: bulanTampil, tahun: e.target.value })}
          >
            {TAHUN.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          {pilih && (
            <button type="button" onClick={() => setPilih(null)} className={btnSecondary}>
              Kembali ke bulan ini
            </button>
          )}
        </div>
      )}

      <div className={`grid grid-cols-1 gap-4 md:grid-cols-3 transition-opacity ${dash.loading ? "opacity-60" : ""}`}>
        {metrik.map((m) => (
          <div key={m.title} className={cardClass}>
            <div className="flex items-start justify-between">
              <span className="text-sm font-medium text-zinc-500">{m.title}</span>
              <span className="bg-zinc-100 p-2.5 text-zinc-900">
                <Icon name={m.icon} className="h-[18px] w-[18px]" />
              </span>
            </div>
            <p className="mt-3 text-4xl font-bold tracking-tight text-black">{m.value}</p>
            <div className="mt-3 flex items-center gap-2 text-xs">
              <span className="bg-zinc-900 px-2 py-0.5 font-semibold text-white">{m.tag}</span>
              <span className="text-zinc-500">{m.note}</span>
            </div>
          </div>
        ))}
        {!data && dash.loading &&
          [0, 1, 2].map((i) => (
            <div key={i} className={cardClass}>
              <p className="text-sm text-zinc-400">Memuat...</p>
            </div>
          ))}
      </div>

      {data?.peran === "Notaris" && (
        <div className={cardClass}>
          <h2 className="mb-5 text-lg font-bold text-black">Kunjungan 12 Bulan Terakhir</h2>
          <div className="flex h-40 items-end gap-2">
            {data.per_bulan.map((b) => {
              const [, bulan] = b.bulan.split("-");
              return (
                <div key={b.bulan} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${b.kunjungan} kunjungan, ${b.klien} klien`}>
                  <span className="text-[10px] font-semibold text-zinc-600">{b.kunjungan}</span>
                  <div
                    className="w-full bg-zinc-900"
                    style={{ height: `${Math.max(2, (b.kunjungan / maksKunjungan) * 100)}px` }}
                  />
                  <span className="text-[10px] text-zinc-500">{BULAN[Number(bulan) - 1]?.slice(0, 3)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className={cardClass}>
          <h2 className="mb-5 text-lg font-bold text-black">Aktivitas Terbaru</h2>
          <ul className="space-y-4">
            {(data?.riwayat_kunjungan ?? []).map((k) => (
              <li key={k.id_buku_tamu} className="flex gap-3">
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 bg-zinc-900" />
                <div>
                  <p className="text-sm text-zinc-700">
                    <strong className="font-semibold text-black">{k.nama}</strong>
                    {k.tujuan ? ` berkunjung untuk ${k.tujuan}` : " berkunjung"}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {formatTanggal(k.tanggal)} · {formatJam(k.jam_masuk)} · {k.status}
                  </p>
                </div>
              </li>
            ))}
            {data && data.riwayat_kunjungan.length === 0 && (
              <li className="text-sm text-zinc-500">Belum ada kunjungan tercatat.</li>
            )}
          </ul>
        </div>

        {data?.peran === "Notaris" ? (
          <div className={cardClass}>
            <h2 className="mb-5 text-lg font-bold text-black">
              Tim Kolaborasi Aktif{" "}
              <span className="text-sm font-medium text-zinc-500">
                ({data.tim.online} online dari {data.tim.total_aktif})
              </span>
            </h2>
            <ul className="divide-y divide-zinc-100">
              {data.tim.anggota.map((m) => (
                <li key={m.id_profil} className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center bg-zinc-900 text-[13px] font-bold text-white">
                      {inisialDari(m.nama, m.inisial)}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-black">{m.nama}</p>
                      <p className="text-xs text-zinc-500">{m.peran}</p>
                    </div>
                  </div>
                  <span
                    className={`border px-2 py-0.5 text-[11px] font-bold ${
                      m.online ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 bg-white text-zinc-500"
                    }`}
                  >
                    {m.online ? "Online" : "Offline"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className={cardClass}>
            <h2 className="mb-5 text-lg font-bold text-black">Ringkasan Berkas Saya</h2>
            <p className="text-sm text-zinc-600">
              Buka Buku Progres untuk melihat dan memperbarui berkas yang menjadi tanggung jawab Anda.
            </p>
          </div>
        )}
      </div>

      {data?.peran === "Notaris" && data.berkas.terdekat_target.length > 0 && (
        <div className={cardClass}>
          <h2 className="mb-5 text-lg font-bold text-black">Berkas Mendekati Target</h2>
          <ul className="divide-y divide-zinc-100">
            {data.berkas.terdekat_target.map((b) => (
              <li key={b.progres_id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span>
                  <strong className="text-black">{b.nama_client}</strong>{" "}
                  <span className="text-zinc-500">· {b.jenis_layanan}</span>
                </span>
                <span className="text-xs text-zinc-600">
                  Target {formatTanggal(b.tanggal_target)} · {b.persentase_progres}%
                  {b.terlambat ? " · TERLAMBAT" : ""}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
