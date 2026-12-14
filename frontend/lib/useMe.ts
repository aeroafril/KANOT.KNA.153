"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export type Me = {
  id_profil: number;
  username: string;
  nama: string;
  peran: "Notaris" | "Staf";
  inisial: string | null;
  izin?: Record<string, boolean>;
};

// Akun yang sedang login (null selama dimuat).
export function useMe() {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let batal = false;
    api<Me>("auth/me")
      .then((res) => {
        if (!batal) setMe(res.data);
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, []);

  return me;
}
