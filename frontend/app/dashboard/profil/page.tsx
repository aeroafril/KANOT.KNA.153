"use client";

import React, { useState } from "react";
import { api, logout } from "@/lib/api";
import { useMe, type Me } from "@/lib/useMe";
import { pesanError } from "@/lib/format";
import { btnPrimary, inputClass, labelClass } from "@/lib/ui";
import { Card, FormError, NoticeBar, type Notice } from "@/components/common";

function FormAkun({ me }: { me: Me }) {
  const [nama, setNama] = useState(me.nama);
  const [username, setUsername] = useState(me.username);
  const [passwordLama, setPasswordLama] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const usernameBerubah = username.trim().toLowerCase() !== me.username;
  const namaBerubah = nama.trim() !== me.nama;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!nama.trim() || !username.trim()) {
      setError("Nama dan username wajib diisi.");
      return;
    }
    if (!namaBerubah && !usernameBerubah) {
      setNotice({ tipe: "ok", teks: "Tidak ada perubahan." });
      return;
    }
    if (usernameBerubah && !passwordLama) {
      setError("Masukkan kata sandi saat ini untuk mengganti username.");
      return;
    }

    setSaving(true);
    try {
      const body: Record<string, string> = {};
      if (namaBerubah) body.nama = nama.trim();
      if (usernameBerubah) {
        body.username = username.trim();
        body.password_lama = passwordLama;
      }
      await api("auth/profil", { method: "PATCH", json: body });
      setNotice({ tipe: "ok", teks: "Profil berhasil diperbarui." });
      setPasswordLama("");
      // Muat ulang agar nama di sidebar ikut berubah.
      window.setTimeout(() => window.location.reload(), 900);
    } catch (err) {
      setError(pesanError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <h2 className="mb-1 text-lg font-bold text-black">Data Akun</h2>
      <p className="mb-4 text-xs text-zinc-500">
        Peran: <strong className="text-zinc-800">{me.peran}</strong>
      </p>
      <NoticeBar notice={notice} onClose={() => setNotice(null)} />
      <FormError pesan={error} />
      <form onSubmit={handleSubmit} noValidate className="mt-3 space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pf_nama" className={labelClass}>
              Nama
            </label>
            <input
              id="pf_nama"
              type="text"
              maxLength={150}
              className={inputClass}
              value={nama}
              disabled={saving}
              onChange={(e) => setNama(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="pf_username" className={labelClass}>
              Username
            </label>
            <input
              id="pf_username"
              type="text"
              autoComplete="off"
              maxLength={50}
              className={inputClass}
              value={username}
              disabled={saving}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
        </div>
        {usernameBerubah && (
          <div className="sm:max-w-sm">
            <label htmlFor="pf_sandi_lama" className={labelClass}>
              Kata Sandi Saat Ini <span className="text-zinc-500">(diperlukan untuk ganti username)</span>
            </label>
            <input
              id="pf_sandi_lama"
              type="password"
              autoComplete="current-password"
              className={inputClass}
              value={passwordLama}
              disabled={saving}
              onChange={(e) => setPasswordLama(e.target.value)}
            />
          </div>
        )}
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </form>
    </Card>
  );
}

function FormPassword({ peran }: { peran: Me["peran"] }) {
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!lama || !baru) {
      setError("Kata sandi saat ini dan kata sandi baru wajib diisi.");
      return;
    }
    if (baru !== ulang) {
      setError("Konfirmasi kata sandi baru tidak sama.");
      return;
    }
    setSaving(true);
    try {
      await api("auth/password", { method: "PATCH", json: { password_lama: lama, password_baru: baru } });
      // Semua sesi lama otomatis berakhir; masuk kembali dengan kata sandi baru.
      await logout();
      window.location.assign("/?sesi=sandi");
    } catch (err) {
      setError(pesanError(err));
      setSaving(false);
    }
  };

  return (
    <Card>
      <h2 className="mb-1 text-lg font-bold text-black">Ubah Kata Sandi</h2>
      <p className="mb-4 text-xs text-zinc-500">
        Setelah diubah, Anda perlu masuk kembali.
        {peran === "Staf" && " Jika lupa kata sandi, minta Notaris mereset dari menu Tim Kolaborasi."}
      </p>
      <FormError pesan={error} />
      <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:max-w-md">
        <div>
          <label htmlFor="pw_lama" className={labelClass}>
            Kata Sandi Saat Ini
          </label>
          <input
            id="pw_lama"
            type="password"
            autoComplete="current-password"
            className={inputClass}
            value={lama}
            disabled={saving}
            onChange={(e) => setLama(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="pw_baru" className={labelClass}>
            Kata Sandi Baru
          </label>
          <input
            id="pw_baru"
            type="password"
            autoComplete="new-password"
            maxLength={72}
            className={inputClass}
            value={baru}
            disabled={saving}
            onChange={(e) => setBaru(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="pw_ulang" className={labelClass}>
            Ulangi Kata Sandi Baru
          </label>
          <input
            id="pw_ulang"
            type="password"
            autoComplete="new-password"
            maxLength={72}
            className={inputClass}
            value={ulang}
            disabled={saving}
            onChange={(e) => setUlang(e.target.value)}
          />
        </div>
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? "Menyimpan..." : "Ubah Kata Sandi"}
        </button>
      </form>
    </Card>
  );
}

export default function ProfilPage() {
  const me = useMe();

  return (
    <div className="space-y-6 text-zinc-900">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-black sm:text-3xl">Profil</h1>
        <p className="mt-1 text-sm text-zinc-500">Lihat dan ubah nama, username, serta kata sandi akun Anda.</p>
      </div>

      {!me ? (
        <Card>
          <p className="text-sm text-zinc-500">Memuat profil...</p>
        </Card>
      ) : (
        <>
          <FormAkun key={me.id_profil} me={me} />
          <FormPassword peran={me.peran} />
        </>
      )}
    </div>
  );
}
