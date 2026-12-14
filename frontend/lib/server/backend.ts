import "server-only";
import { COOKIE_NAME } from "@/lib/session";

export { COOKIE_NAME };

export const BACKEND_TIMEOUT_MS = 30_000;

export const TOKEN_COOKIE_BASE = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure:
    process.env.COOKIE_SECURE === "true" ||
    (process.env.COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production"),
  path: "/",
};

export class ConfigError extends Error {}

export function backendUrl(path: string, search = ""): URL {
  const raw = process.env.BACKEND_URL;
  if (!raw) {
    throw new ConfigError("BACKEND_URL belum diisi di frontend/.env.local");
  }
  const base = new URL(raw);
  const url = new URL(`/api/${path}`, base);
  url.search = search;
  if (url.origin !== base.origin) {
    throw new ConfigError("Alamat backend tidak valid");
  }
  return url;
}

export function jsonError(status: number, message: string, errors?: unknown) {
  return Response.json(
    { success: false, message, ...(errors ? { errors } : {}) },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export function clientIp(request: Request): string | null {
  if (process.env.TRUST_PROXY_HEADERS !== "true") {
    return null;
  }
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip");
  return ip || null;
}

export function isSameOrigin(request: Request): boolean {
  const allowed = (process.env.APP_ORIGIN ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const origin = request.headers.get("origin");

  if (origin) {
    if (allowed.length > 0) {
      return allowed.includes(origin);
    }
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const site = request.headers.get("sec-fetch-site");
  if (site) {
    return site === "same-origin" || site === "none";
  }
  return true;
}

export function cookieMaxAge(lifetime: unknown): number {
  const cocok = typeof lifetime === "string" ? /^(\d+)\s*([smhd])$/.exec(lifetime.trim()) : null;
  if (!cocok) {
    return 8 * 60 * 60;
  }
  const satuan = { s: 1, m: 60, h: 3600, d: 86400 }[cocok[2] as "s" | "m" | "h" | "d"];
  return Number(cocok[1]) * satuan;
}
