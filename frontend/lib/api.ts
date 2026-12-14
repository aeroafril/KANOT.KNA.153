export type ApiMeta = {
  page: number;
  limit: number;
  total: number;
  total_halaman: number;
};

export type ApiFieldError = { field: string; pesan: string };

export type ApiResult<T> = {
  success: boolean;
  message: string;
  data: T;
  meta?: ApiMeta;
};

export class ApiError extends Error {
  status: number;
  errors?: ApiFieldError[];

  constructor(status: number, message: string, errors?: ApiFieldError[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

type ApiOptions = Omit<RequestInit, "body" | "headers"> & {
  json?: unknown;
  headers?: Record<string, string>;
};

async function bacaJson(response: Response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function sesiBerakhir(status: number) {
  if (status === 401 && typeof window !== "undefined" && window.location.pathname !== "/") {
    window.location.assign("/?sesi=berakhir");
  }
}

export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<ApiResult<T>> {
  const { json, headers, ...sisa } = options;
  const response = await fetch(`/api/backend/${path.replace(/^\/+/, "")}`, {
    ...sisa,
    headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });

  const body = await bacaJson(response);
  sesiBerakhir(response.status);

  if (!response.ok) {
    throw new ApiError(response.status, body?.message ?? "Terjadi kesalahan pada server", body?.errors);
  }
  return body as ApiResult<T>;
}

export async function login(username: string, password: string, remember = false) {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, remember }),
  });
  const body = await bacaJson(response);
  if (!response.ok) {
    throw new ApiError(response.status, body?.message ?? "Login gagal", body?.errors);
  }
  return body as ApiResult<{ user: { id_profil: number; username: string; nama: string; peran: string } }>;
}

export async function logout() {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
}

export async function unduh(path: string, namaCadangan = "laporan") {
  const response = await fetch(`/api/backend/${path.replace(/^\/+/, "")}`);
  sesiBerakhir(response.status);

  if (!response.ok) {
    const body = await bacaJson(response);
    throw new ApiError(response.status, body?.message ?? "Gagal mengunduh berkas");
  }

  const disposisi = response.headers.get("content-disposition") ?? "";
  const nama = /filename="?([^";]+)"?/.exec(disposisi)?.[1] ?? namaCadangan;
  const url = URL.createObjectURL(await response.blob());
  const tautan = document.createElement("a");
  tautan.href = url;
  tautan.download = nama;
  // Ditempel ke halaman agar unduhan juga jalan di Firefox/Safari.
  document.body.appendChild(tautan);
  tautan.click();
  tautan.remove();
  // Jangan langsung dicabut: sebagian browser belum selesai membaca berkas.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
