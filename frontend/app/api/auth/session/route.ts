import { NextResponse, type NextRequest } from "next/server";
import { BACKEND_TIMEOUT_MS, COOKIE_NAME, backendUrl } from "@/lib/server/backend";

// Memeriksa apakah sesi masih sah. Selalu menjawab 200 (tidak pernah 401) supaya
// console browser bersih, dan menghapus cookie lama yang sudah tidak sah.
export async function GET(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  const headers = { "Cache-Control": "no-store" };

  const tidakLogin = (hapusCookie: boolean) => {
    const response = NextResponse.json({ authenticated: false }, { headers });
    if (hapusCookie) response.cookies.delete(COOKIE_NAME);
    return response;
  };

  if (!token) return tidakLogin(false);

  try {
    const upstream = await fetch(backendUrl("auth/me"), {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    if (upstream.ok) return NextResponse.json({ authenticated: true }, { headers });
    // Hanya hapus cookie jika backend benar-benar menolak token (401).
    return tidakLogin(upstream.status === 401);
  } catch {
    return tidakLogin(false);
  }
}
