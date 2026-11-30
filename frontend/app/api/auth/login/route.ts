import { NextResponse, type NextRequest } from "next/server";
import {
  BACKEND_TIMEOUT_MS,
  COOKIE_NAME,
  ConfigError,
  TOKEN_COOKIE_BASE,
  backendUrl,
  clientIp,
  cookieMaxAge,
  isSameOrigin,
  jsonError,
} from "@/lib/server/backend";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return jsonError(403, "Permintaan ditolak (asal tidak sah)");
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Format permintaan tidak valid");
  }

  const { username, password, remember } = body ?? {};
  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    return jsonError(400, "Username dan password wajib diisi");
  }

  const headers = new Headers({ "Content-Type": "application/json" });
  const ip = clientIp(request);
  if (ip) {
    headers.set("X-Forwarded-For", ip);
  }

  let upstream: Response;
  try {
    upstream = await fetch(backendUrl("auth/login"), {
      method: "POST",
      headers,
      body: JSON.stringify({ username, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof ConfigError) {
      console.error(err.message);
      return jsonError(500, "Konfigurasi server belum lengkap");
    }
    return jsonError(502, "Server backend tidak dapat dihubungi");
  }

  const hasil = await upstream.json().catch(() => null);
  const token: unknown = hasil?.data?.token;

  if (!upstream.ok || typeof token !== "string") {
    const status = upstream.ok ? 502 : upstream.status;
    return jsonError(status, hasil?.message ?? "Login gagal", hasil?.errors);
  }

  const response = NextResponse.json(
    { success: true, message: "Login berhasil", data: { user: hasil.data.user } },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set(COOKIE_NAME, token, {
    ...TOKEN_COOKIE_BASE,
    ...(remember === true ? { maxAge: cookieMaxAge(hasil.data.kedaluwarsa) } : {}),
  });
  return response;
}
