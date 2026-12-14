import { NextResponse, type NextRequest } from "next/server";
import {
  BACKEND_TIMEOUT_MS,
  COOKIE_NAME,
  ConfigError,
  backendUrl,
  clientIp,
  isSameOrigin,
  jsonError,
} from "@/lib/server/backend";

const RUTE_DIIZINKAN = new Set([
  "tim",
  "audit",
  "dashboard",
  "buku-tamu",
  "progres",
  "surat",
  "registrasi",
  "buku",
  "reportorium",
  "klapper",
  "laporan",
]);

const HEADER_REQUEST = ["content-type", "accept", "if-none-match"];
const HEADER_RESPONSE = ["content-type", "content-disposition", "etag", "cache-control"];

type Context = { params: Promise<{ path: string[] }> };

async function teruskan(request: NextRequest, { params }: Context) {
  const { path } = await params;

  if (path.some((bagian) => bagian === "" || bagian === "." || bagian === ".." || bagian.includes("\\"))) {
    return jsonError(400, "Alamat tidak valid");
  }

  const [pertama, kedua] = path;
  const diizinkan =
    RUTE_DIIZINKAN.has(pertama) || (pertama === "auth" && path.length === 2 && ["me", "profil", "password"].includes(kedua));
  if (!diizinkan) {
    return jsonError(404, "Rute tidak ditemukan");
  }

  if (request.method !== "GET" && !isSameOrigin(request)) {
    return jsonError(403, "Permintaan ditolak (asal tidak sah)");
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return jsonError(401, "Silakan login terlebih dahulu");
  }

  const headers = new Headers();
  for (const nama of HEADER_REQUEST) {
    const nilai = request.headers.get(nama);
    if (nilai) headers.set(nama, nilai);
  }
  headers.set("Authorization", `Bearer ${token}`);
  headers.set("Cache-Control", "max-age=0");
  const ip = clientIp(request);
  if (ip) headers.set("X-Forwarded-For", ip);

  const init: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers,
    cache: "no-store",
    redirect: "manual",
    signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
  };
  if (request.method !== "GET" && request.body) {
    init.body = request.body;
    init.duplex = "half";
  }

  let upstream: Response;
  try {
    const tujuan = backendUrl(path.map(encodeURIComponent).join("/"), request.nextUrl.search);
    upstream = await fetch(tujuan, init);
  } catch (err) {
    if (err instanceof ConfigError) {
      console.error(err.message);
      return jsonError(500, "Konfigurasi server belum lengkap");
    }
    return jsonError(502, "Server backend tidak dapat dihubungi");
  }

  const keluar = new Headers();
  for (const nama of HEADER_RESPONSE) {
    const nilai = upstream.headers.get(nama);
    if (nilai) keluar.set(nama, nilai);
  }
  if (!keluar.has("cache-control")) {
    keluar.set("Cache-Control", "private, no-cache");
  }

  const response = new NextResponse(upstream.body, { status: upstream.status, headers: keluar });
  if (upstream.status === 401) {
    response.cookies.delete(COOKIE_NAME);
  }
  return response;
}

export {
  teruskan as GET,
  teruskan as POST,
  teruskan as PATCH,
  teruskan as DELETE,
};
