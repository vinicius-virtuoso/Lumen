/** Builds an unsigned JWT-shaped string; the web app only reads claims for routing, the API verifies signatures. */
export function fakeJwt(claims: { sub?: string; role?: string; exp?: number }): string {
  const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: "user-1", role: "USER", ...claims })}.signature`;
}

export const inMinutes = (minutes: number) => Math.floor(Date.now() / 1000) + minutes * 60;
