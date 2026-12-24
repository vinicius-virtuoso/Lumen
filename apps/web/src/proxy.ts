import type { Role } from "@lumen/shared";
import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, apiUrl } from "./lib/config";
import { decodeClaims, isFresh } from "./lib/jwt";
import { expiredSessionCookies, sessionCookies, type TokenPair } from "./lib/session-cookies";

const ADMIN_ONLY = ["/admin/users"];

type Refreshed = { pair: TokenPair; role: Role } | "refused" | "unreachable";
const inFlight = new Map<string, { result: Promise<Refreshed>; startedAt: number }>();
const SHARE_WINDOW_MS = 15_000;

/**
 * One refresh per stale refresh token: a page load fires several requests with the same cookies, and the API revokes a
 * whole session if an already-rotated token is replayed. Requests inside the window share the first answer.
 * shortcut: shared per server instance only, upgrade to a short grace period for rotated tokens in the API if this ever runs on many instances.
 */
function refreshOnce(refreshToken: string): Promise<Refreshed> {
  const now = Date.now();
  for (const [token, entry] of inFlight) if (now - entry.startedAt > SHARE_WINDOW_MS) inFlight.delete(token);

  const existing = inFlight.get(refreshToken);
  if (existing) return existing.result;

  const result = exchange(refreshToken);
  inFlight.set(refreshToken, { result, startedAt: now });
  return result;
}

async function exchange(refreshToken: string): Promise<Refreshed> {
  try {
    const response = await fetch(`${apiUrl()}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
    if (response.status === 401 || response.status === 400) return "refused";
    if (!response.ok) return "unreachable";
    const pair = (await response.json()) as TokenPair;
    const claims = decodeClaims(pair.accessToken);
    return claims ? { pair, role: claims.role } : "refused";
  } catch {
    return "unreachable";
  }
}

const redirectTo = (request: NextRequest, path: string) => NextResponse.redirect(new URL(path, request.url));

function allowed(role: Role, pathname: string): boolean {
  if (!pathname.startsWith("/admin")) return true;
  if (ADMIN_ONLY.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return role === "ADMIN";
  return role === "ADMIN" || role === "MANAGER";
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  // The login page and the landing page at / are the only routes a signed-out visitor may open.
  const onLoginPage = pathname === "/login" || pathname === "/";

  let claims = decodeClaims(request.cookies.get(ACCESS_COOKIE)?.value);
  let rotated: TokenPair | null = null;

  if (!(claims && isFresh(claims))) {
    claims = null;
    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    if (refreshToken) {
      const outcome = await refreshOnce(refreshToken);
      if (typeof outcome === "object") {
        rotated = outcome.pair;
        claims = decodeClaims(outcome.pair.accessToken);
      } else if (outcome === "refused" && !onLoginPage) {
        const response = redirectTo(request, "/login");
        for (const cookie of expiredSessionCookies()) response.cookies.set(cookie);
        return response;
      }
    }
  }

  if (!claims) return onLoginPage ? NextResponse.next() : redirectTo(request, "/login");
  if (!allowed(claims.role, pathname)) return redirectTo(request, "/reports");

  if (!rotated) return NextResponse.next();

  // Hand the new tokens to the page being rendered now (request cookies) and to the browser (response cookies).
  for (const cookie of sessionCookies(rotated)) request.cookies.set(cookie.name, cookie.value);
  const response = NextResponse.next({ request: { headers: request.headers } });
  for (const cookie of sessionCookies(rotated)) response.cookies.set(cookie);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|opengraph-image|.*\\.[a-zA-Z0-9]+$).*)"],
};
