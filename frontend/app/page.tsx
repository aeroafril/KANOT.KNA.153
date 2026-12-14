"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError, login } from "@/lib/api";
import { btnPrimary, inputClass, labelClass } from "@/lib/ui";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    let batal = false;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { authenticated?: boolean }) => {
        if (batal) return;
        if (data.authenticated) {
          router.replace("/dashboard");
          return;
        }
        const alasan = new URLSearchParams(window.location.search).get("sesi");
        if (alasan === "berakhir") setInfo("Sesi Anda telah berakhir. Silakan masuk kembali.");
        if (alasan === "sandi") setInfo("Kata sandi berhasil diubah. Silakan masuk dengan kata sandi baru.");
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, [router]);

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!username.trim()) {
      setError("Username wajib diisi.");
      return;
    }
    if (!password) {
      setError("Kata sandi wajib diisi.");
      return;
    }

    setIsLoading(true);
    try {
      await login(username.trim(), password, rememberMe);
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Terjadi kesalahan. Coba lagi.");
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-100 p-0 lg:p-6">
      <div
        className="relative flex min-h-screen w-full max-w-6xl justify-center overflow-hidden border-zinc-300 bg-zinc-900 bg-cover bg-center lg:min-h-[calc(100vh-3rem)] lg:justify-end lg:border"
        style={{
          backgroundImage:
            "url('/login-bg.jpg'), url('/login-bg.svg'), linear-gradient(135deg, #09090b, #3f3f46)",
        }}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/60 via-black/20 to-transparent" />

        <aside className="relative hidden h-full w-full flex-1 flex-col justify-between p-12 text-white lg:flex">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center bg-white text-xl font-bold text-black">
              K
            </div>
            <span className="text-lg font-semibold tracking-tight">Kanot.KNA.153</span>
          </div>

          <div className="my-auto max-w-md">
            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              Kelola Data Anda dengan Lebih <span className="text-zinc-300 underline decoration-zinc-500 underline-offset-8">Profesional</span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-white/80">Rekapitulasi data kanot-153</p>
          </div>

          <p className="text-sm text-white/70">© 2026 Kanot.KNA.153. All rights reserved.</p>
        </aside>

        <main className="relative mx-5 my-5 w-full max-w-md self-center border border-zinc-300 bg-white p-7 text-zinc-900 shadow-2xl sm:p-10 lg:mx-8 lg:my-6 lg:w-[420px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center bg-zinc-900 text-lg font-bold text-white">
              K
            </div>
            <span className="text-lg font-semibold tracking-tight text-black">Kanot.KNA.153</span>
          </div>

          <div className="mb-6">
            <h2 className="text-3xl font-bold tracking-tight text-black lg:text-center">Selamat Datang</h2>
          </div>

          <div className="mb-6 flex gap-3 border border-zinc-300 bg-zinc-50 p-4 text-sm leading-relaxed text-zinc-700">
            <svg
              className="mt-0.5 h-5 w-5 shrink-0 text-zinc-900"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>
              <strong className="text-black">Akses Terbatas:</strong> Hanya pengguna dengan akun yang telah terdaftar
              resmi oleh Administrator yang diperkenankan mengakses sistem ini.
            </span>
          </div>

          {info && (
            <div role="status" className="mb-4 border border-zinc-400 bg-zinc-100 p-3.5 text-sm text-zinc-900">
              {info}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleLogin} noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 border border-zinc-900 bg-zinc-100 p-3.5 text-sm text-zinc-900"
              >
                <svg
                  className="mt-0.5 h-[18px] w-[18px] shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="username" className={labelClass}>
                Username
              </label>
              <input
                id="username"
                type="text"
                autoFocus
                autoComplete="username"
                autoCapitalize="none"
                className={inputClass}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div>
              <label htmlFor="password" className={labelClass}>
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className={`${inputClass} pr-12`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  disabled={isLoading}
                  className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-800 disabled:opacity-50"
                >
                  {showPassword ? (
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
              <input
                type="checkbox"
                className="h-4 w-4 accent-zinc-900"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={isLoading}
              />
              <span>Ingat Saya</span>
            </label>

            <button type="submit" disabled={isLoading} className={`${btnPrimary} w-full py-3.5 text-[15px]`}>
              {isLoading ? (
                <>
                  <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                    aria-hidden="true"
                  />
                  Memproses...
                </>
              ) : (
                "Masuk ke Akun"
              )}
            </button>
          </form>
        </main>
      </div>
    </div>
  );
}