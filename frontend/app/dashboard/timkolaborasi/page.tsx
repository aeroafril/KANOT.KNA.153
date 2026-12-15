"use client";

import React, { useState } from "react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { useMe } from "@/lib/useMe";
import { pesanError } from "@/lib/format";
import { btnPrimary, btnSecondary, btnSmall, inputClass, labelClass } from "@/lib/ui";
import { Card, FormError, Modal, NoticeBar, type Notice } from "@/components/common";

type Anggota = {
  id_profil: number;
  username: string;
  nama: string;
  peran: "Notaris" | "Staf";
  inisial: string | null;
  status: "aktif" | "nonaktif";
  terakhir_aktif: string | null;
  online: boolean;
};

type Mode = { tipe: "tambah" } | { tipe: "password"; anggota: Anggota };

function inisialDari(a: { nama: string; inisial: string | null }) {
  return (
    a.inisial ||
    a.nama
      .split(/\s+/)
      .slice(0, 2)
      .map((k) => k[0]?.toUpperCase() ?? "")
      .join("") ||
    "?"
  );
}

export default function TimKolaborasi() {
  const me = useMe();
  const [tick, setTick] = useState(0);
  const daftar = useApi<Anggota[]>("tim", tick);

  const [mode, setMode] = useState<Mode | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [nama, setNama] = useState("");

  const anggota = daftar.data ?? [];
  const refresh = () => setTick((t) => t + 1);

  const tutup = () => {
    setMode(null);
    setFormError("");
    setUsername("");
    setPassword("");
    setNama("");
  };

  const bukaTambah = () => {
    tutup();
    setNotice(null);
    setMode({ tipe: "tambah" });
  };

  const bukaPassword = (a: Anggota) => {
    tutup();
    setNotice(null);
    setMode({ tipe: "password", anggota: a });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mode) return;
    setFormError("");
    setSaving(true);
    try {
      if (mode.tipe === "tambah") {
        if (!nama.trim() || !username.trim() || !password) {
          setFormError("Nama, username, dan kata sandi wajib diisi.");
          return;
        }
        // Staf baru otomatis boleh mengakses semua buku; tidak perlu memilih izin.
        await api("tim", {
          method: "POST",
          json: { username: username.trim(), password, nama: nama.trim() },
        });
        setNotice({ tipe: "ok", teks: "Akun staf berhasil ditambahkan dengan akses ke semua buku." });
      } else {
        if (!password) {
          setFormError("Kata sandi baru wajib diisi.");
          return;
        }
        await api(`tim/${mode.anggota.id_profil}/password`, {
          method: "PATCH",
          json: { password_baru: password },
        });
        setNotice({
          tipe: "ok",
          teks: `Kata sandi ${mode.anggota.nama} berhasil direset. Sesi login lamanya otomatis berakhir.`,
        });
      }
      tutup();
      refresh();
    } catch (err) {
      setFormError(pesanError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (a: Anggota) => {
    const baru = a.status === "aktif" ? "nonaktif" : "aktif";
    const pesan =
      baru === "nonaktif"
        ? `Nonaktifkan ${a.nama}? Akun ini tidak dapat login sampai diaktifkan kembali.`
        : `Aktifkan kembali ${a.nama}?`;
    if (!window.confirm(pesan)) return;
    try {
      await api(`tim/${a.id_profil}/status`, { method: "PATCH", json: { status: baru } });
      setNotice({ tipe: "ok", teks: `${a.nama} sekarang ${baru}.` });
      refresh();
    } catch (err) {
      setNotice({ tipe: "error", teks: pesanError(err) });
    }
  };

  const bukanNotaris = me !== null && me.peran !== "Notaris";

  return (
    <div className="space-y-6 text-zinc-900">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-black sm:text-3xl">Anggota Tim Kolaboratif</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Tambah akun staf dan atur ulang kata sandi jika staf lupa. Staf baru otomatis dapat mengakses semua buku.
          </p>
        </div>
        {!bukanNotaris && (
          <button type="button" onClick={bukaTambah} className={btnPrimary}>
            + Tambah Anggota
          </button>
        )}
      </div>

      <NoticeBar notice={notice} onClose={() => setNotice(null)} />

      {bukanNotaris && (
        <Card>
          <p className="text-sm text-zinc-700">
            Halaman ini hanya dapat dikelola oleh Notaris. Hubungi Notaris untuk perubahan akun atau kata sandi.
          </p>
        </Card>
      )}

      {!bukanNotaris && (
        <Card>
          {daftar.error && <p className="mb-4 text-sm text-zinc-700">{daftar.error}</p>}
          <div className={`divide-y divide-zinc-200 transition-opacity ${daftar.loading ? "opacity-60" : ""}`}>
            {anggota.map((a) => {
              const diri = me?.id_profil === a.id_profil;
              return (
                <div key={a.id_profil} className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center bg-zinc-900 text-sm font-bold text-white">
                      {inisialDari(a)}
                    </span>
                    <div>
                      <p className="font-bold text-black">
                        {a.nama}
                        {diri && <span className="ml-2 text-xs font-semibold text-zinc-500">(Anda)</span>}
                      </p>
                      <p className="text-xs text-zinc-500">
                        @{a.username} · {a.peran}
                      </p>
                      <div className="mt-1 flex gap-1.5">
                        <span
                          className={`border px-2 py-0.5 text-[11px] font-bold ${
                            a.online
                              ? "border-zinc-900 bg-zinc-900 text-white"
                              : "border-zinc-300 bg-white text-zinc-500"
                          }`}
                        >
                          {a.online ? "Online" : "Offline"}
                        </span>
                        <span
                          className={`border px-2 py-0.5 text-[11px] font-bold ${
                            a.status === "aktif"
                              ? "border-zinc-400 bg-zinc-200 text-zinc-900"
                              : "border-zinc-300 bg-white text-zinc-500 line-through"
                          }`}
                        >
                          {a.status === "aktif" ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {!diri && (
                      <button
                        type="button"
                        onClick={() => bukaPassword(a)}
                        className={`${btnSmall} bg-zinc-600 hover:bg-zinc-700`}
                      >
                        Reset Sandi
                      </button>
                    )}
                    {!diri && (
                      <button
                        type="button"
                        onClick={() => handleStatus(a)}
                        className={`${btnSmall} bg-zinc-500 hover:bg-zinc-600`}
                      >
                        {a.status === "aktif" ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    )}
                    {diri && <span className="text-xs text-zinc-400">Ubah akun sendiri di menu Profil</span>}
                  </div>
                </div>
              );
            })}
            {!daftar.loading && anggota.length === 0 && !daftar.error && (
              <p className="py-8 text-center text-sm text-zinc-500">Belum ada anggota tim.</p>
            )}
            {daftar.loading && anggota.length === 0 && (
              <p className="py-8 text-center text-sm text-zinc-500">Memuat data...</p>
            )}
          </div>
        </Card>
      )}

      {mode && (
        <Modal
          judul={mode.tipe === "tambah" ? "Tambah Anggota Tim" : `Reset Kata Sandi: ${mode.anggota.nama}`}
          deskripsi={
            mode.tipe === "tambah"
              ? "Cukup isi nama, username, dan kata sandi. Akun baru berperan Staf dengan akses ke semua buku."
              : "Kata sandi minimal 8 karakter. Staf yang sedang login akan otomatis keluar."
          }
        >
          <FormError pesan={formError} />
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode.tipe === "tambah" && (
              <>
                <div>
                  <label htmlFor="t_nama" className={labelClass}>
                    Nama Lengkap
                  </label>
                  <input
                    id="t_nama"
                    type="text"
                    maxLength={150}
                    className={inputClass}
                    value={nama}
                    disabled={saving}
                    onChange={(e) => setNama(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="t_username" className={labelClass}>
                    Username
                  </label>
                  <input
                    id="t_username"
                    type="text"
                    autoComplete="off"
                    maxLength={50}
                    className={inputClass}
                    value={username}
                    disabled={saving}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="t_password" className={labelClass}>
                {mode.tipe === "tambah" ? "Kata Sandi" : "Kata Sandi Baru"}
              </label>
              <input
                id="t_password"
                type="password"
                autoComplete="new-password"
                maxLength={72}
                className={inputClass}
                value={password}
                disabled={saving}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={tutup} disabled={saving} className={btnSecondary}>
                Batal
              </button>
              <button type="submit" disabled={saving} className={btnPrimary}>
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
