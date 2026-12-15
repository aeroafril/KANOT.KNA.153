"use client";

import type { ReactNode } from "react";
import { cardClass } from "@/lib/ui";

export type Notice = { tipe: "ok" | "error"; teks: string };

export function NoticeBar({ notice, onClose }: { notice: Notice | null; onClose: () => void }) {
  if (!notice) return null;
  return (
    <div
      role={notice.tipe === "error" ? "alert" : "status"}
      className={`flex items-start justify-between gap-3 border p-3.5 text-sm ${
        notice.tipe === "error"
          ? "border-zinc-500 bg-zinc-100 text-zinc-900"
          : "border-zinc-300 bg-white text-zinc-700"
      }`}
    >
      <span>{notice.teks}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup pesan"
        className="cursor-pointer text-zinc-500 hover:text-black"
      >
        ×
      </button>
    </div>
  );
}

export function FormError({ pesan }: { pesan: string }) {
  if (!pesan) return null;
  return (
    <div role="alert" className="mb-4 border border-zinc-500 bg-zinc-100 p-3 text-sm text-zinc-900">
      {pesan}
    </div>
  );
}

export const LIMIT_OPSI = [10, 25, 50, 100];

export function Pagination({
  page,
  totalHalaman,
  total,
  loading,
  onPage,
  limit,
  onLimit,
}: {
  page: number;
  totalHalaman: number;
  total: number;
  loading: boolean;
  onPage: (page: number) => void;
  limit: number;
  onLimit: (limit: number) => void;
}) {
  const tombol =
    "border border-zinc-300 bg-white px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer";
  const dari = total === 0 ? 0 : (page - 1) * limit + 1;
  const sampai = Math.min(page * limit, total);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-600">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2">
          Tampilkan
          <select
            value={limit}
            onChange={(e) => onLimit(Number(e.target.value))}
            className="border border-zinc-300 bg-white px-2 py-1 text-sm text-zinc-900 outline-none focus:border-zinc-800"
          >
            {LIMIT_OPSI.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          baris per halaman
        </label>
        <span>
          Menampilkan {dari}–{sampai} dari {total} data
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button className={tombol} disabled={page <= 1 || loading} onClick={() => onPage(page - 1)}>
          Sebelumnya
        </button>
        <span className="px-1">
          Halaman {page} dari {Math.max(totalHalaman, 1)}
        </span>
        <button className={tombol} disabled={page >= totalHalaman || loading} onClick={() => onPage(page + 1)}>
          Berikutnya
        </button>
      </div>
    </div>
  );
}

export function Modal({
  judul,
  deskripsi,
  children,
}: {
  judul: string;
  deskripsi?: string;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto border border-zinc-300 bg-white p-6 shadow-xl">
        <h3 className="text-lg font-extrabold text-black">{judul}</h3>
        {deskripsi && <p className="mb-5 mt-1 text-xs text-zinc-500">{deskripsi}</p>}
        {children}
      </div>
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`${cardClass} ${className}`}>{children}</div>;
}
