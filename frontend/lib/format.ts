import { ApiError } from "@/lib/api";

export const BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export const BULAN_OPSI = BULAN.map((label, i) => ({
  value: String(i + 1).padStart(2, "0"),
  label,
}));

// Daftar tahun statis (tanpa membaca jam saat render).
export const TAHUN = Array.from({ length: 12 }, (_, i) => String(2024 + i));

export function formatTanggal(nilai: string | null | undefined) {
  if (!nilai) return "-";
  const [tahun, bulan, hari] = nilai.slice(0, 10).split("-");
  const nama = BULAN[Number(bulan) - 1];
  if (!tahun || !bulan || !hari || !nama) return nilai;
  return `${hari} ${nama} ${tahun}`;
}

// Tanggal + jam (WIB) dari timestamp ISO, contoh: "04 Des 2026, 14.05".
export function formatWaktu(nilai: string | null | undefined) {
  if (!nilai) return "-";
  const d = new Date(nilai);
  if (Number.isNaN(d.getTime())) return String(nilai);
  const tanggal = d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  const jam = d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });
  return `${tanggal}, ${jam}`;
}

export function formatJam(nilai: string | null | undefined) {
  return nilai ? nilai.slice(0, 5) : "-";
}

export function formatRupiah(nilai: string | number | null | undefined) {
  if (nilai === null || nilai === undefined || nilai === "") return "-";
  const angka = Number(nilai);
  if (Number.isNaN(angka)) return String(nilai);
  return `Rp ${angka.toLocaleString("id-ID", { maximumFractionDigits: 2 })}`;
}

// Tanggal lokal (bukan UTC) dalam format YYYY-MM-DD.
export function tanggalLokal(d: Date) {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function jamLokal(d: Date) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

// Rentang tanggal (dari/sampai) untuk filter bulan dan/atau tahun.
export function rentangTanggal(bulan: string, tahun: string): { dari?: string; sampai?: string } {
  if (!tahun) return {};
  if (!bulan) return { dari: `${tahun}-01-01`, sampai: `${tahun}-12-31` };
  const akhir = new Date(Number(tahun), Number(bulan), 0).getDate();
  return { dari: `${tahun}-${bulan}-01`, sampai: `${tahun}-${bulan}-${String(akhir).padStart(2, "0")}` };
}

export function pesanError(err: unknown) {
  if (err instanceof ApiError) {
    if (err.errors && err.errors.length > 0) {
      return err.errors.map((e) => e.pesan).join(", ");
    }
    return err.message;
  }
  return "Terjadi kesalahan. Coba lagi.";
}
