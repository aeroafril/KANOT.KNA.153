import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME } from "@/lib/session";

// Penjaga halaman: /dashboard/* hanya untuk pengguna yang membawa cookie sesi.
// Ini pemeriksaan awal (cookie ada atau tidak). Keabsahan token tetap diperiksa
// backend pada setiap request API; token kedaluwarsa -> 401 -> cookie dihapus ->
// pengguna dikembalikan ke halaman login.
export function proxy(request: NextRequest) {
  if (!request.cookies.has(COOKIE_NAME)) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
