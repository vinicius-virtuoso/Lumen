import type { Role } from "@lumen/shared";

export type Claims = { sub: string; role: Role; exp: number };

const ROLE_NAMES = ["ADMIN", "MANAGER", "USER"];

/**
 * Reads the claims of a JWT WITHOUT checking its signature. Use it only to decide where to send a visitor
 * (redirects, expiry); the API verifies the token on every call that matters.
 */
export function decodeClaims(token: string | undefined): Claims | null {
  const payload = token?.split(".")[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof claims.sub !== "string" || typeof claims.exp !== "number" || !ROLE_NAMES.includes(claims.role)) return null;
    return { sub: claims.sub, role: claims.role, exp: claims.exp };
  } catch {
    return null;
  }
}

/** True while the token has more than `skewSeconds` left, so a request does not leave with a token about to die. */
export const isFresh = (claims: Claims, skewSeconds = 5) => claims.exp * 1000 > Date.now() + skewSeconds * 1000;
