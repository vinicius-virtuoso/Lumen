import { ACCESS_COOKIE, REFRESH_COOKIE } from "./config";

export type TokenPair = { accessToken: string; refreshToken: string };

const REFRESH_TTL_SECONDS = 14 * 24 * 60 * 60;

/** Both cookies live as long as the refresh token; the access token's own `exp` decides when to refresh. */
const options = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: REFRESH_TTL_SECONDS,
});

/** The cookie writes for a token pair, shaped for `cookies.set(...)` on a request, response or `next/headers` store. */
export const sessionCookies = (pair: TokenPair) => [
  { name: ACCESS_COOKIE, value: pair.accessToken, ...options() },
  { name: REFRESH_COOKIE, value: pair.refreshToken, ...options() },
];

export const expiredSessionCookies = () =>
  [ACCESS_COOKIE, REFRESH_COOKIE].map((name) => ({ name, value: "", ...options(), maxAge: 0 }));
