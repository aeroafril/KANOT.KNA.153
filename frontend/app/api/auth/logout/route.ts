import { NextResponse, type NextRequest } from "next/server";
import {
  BACKEND_TIMEOUT_MS,
  COOKIE_NAME,
  backendUrl,
  clientIp,
  isSameOrigin,
  jsonError,
} from "@/lib/server/backend";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return jsonError(403, "Permintaan ditolak (asal tidak sah)");
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;

  if (token) {
    const headers = new Headers({ Authorization: `Bearer ${token}` });
    const ip = clientIp(request);
    if (ip) {
      headers.set("X-Forwarded-For", ip);
    }
    try {
      await fetch(backendUrl("auth/logout"), {
        method: "POST",
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
      });
    } catch {}
  }

  const response = NextResponse.json(
    { success: true, message: "Logout berhasil", data: null },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.delete(COOKIE_NAME);
  return response;
}
