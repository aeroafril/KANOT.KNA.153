"use client";

import { useEffect, useState } from "react";
import { api, type ApiMeta } from "@/lib/api";
import { pesanError } from "@/lib/format";

type Hasil<T> = { kunci: string; data?: T; meta?: ApiMeta; error?: string };

// Mengambil data GET dari backend. Kirim url null untuk menunda pengambilan.
// "tick" dinaikkan untuk memuat ulang setelah tambah/ubah/hapus.
export function useApi<T>(url: string | null, tick = 0) {
  const [hasil, setHasil] = useState<Hasil<T> | null>(null);
  const kunci = `${url}|${tick}`;

  useEffect(() => {
    if (!url) return;
    let batal = false;
    api<T>(url)
      .then((res) => {
        if (!batal) setHasil({ kunci, data: res.data, meta: res.meta });
      })
      .catch((err) => {
        if (!batal) setHasil({ kunci, error: pesanError(err) });
      });
    return () => {
      batal = true;
    };
  }, [kunci, url]);

  const terkini = hasil?.kunci === kunci;
  return {
    // Data terakhir tetap ditampilkan selama data baru dimuat.
    data: url === null ? undefined : hasil?.data,
    meta: url === null ? undefined : hasil?.meta,
    error: url !== null && terkini ? hasil?.error : undefined,
    loading: url !== null && !terkini,
  };
}

export function buatUrl(path: string, params: Record<string, string | number | undefined | null>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  }
  const qs = q.toString();
  return qs ? `${path}?${qs}` : path;
}
