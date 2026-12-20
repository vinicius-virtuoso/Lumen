import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeJwt, inMinutes } from "@/test/tokens";
import { proxy } from "./proxy";

const ORIGIN = "http://localhost:3000";
const fetchMock = vi.fn();

function request(path: string, cookies: Record<string, string> = {}) {
  const header = Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ");
  return new NextRequest(`${ORIGIN}${path}`, { headers: header ? { cookie: header } : {} });
}
const asRole = (role: string) => ({ lumen_access: fakeJwt({ role, exp: inMinutes(10) }) });
const redirectTarget = (response: Response) => {
  const location = response.headers.get("location");
  return location ? new URL(location).pathname : null;
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("proxy: signed-out visitors", () => {
  it("redirects unauthenticated requests to /login", async () => {
    expect(redirectTarget(await proxy(request("/reports")))).toBe("/login");
    expect(redirectTarget(await proxy(request("/admin/audit")))).toBe("/login");
  });

  it("lets the login page through", async () => {
    const response = await proxy(request("/login"));
    expect(response.headers.get("location")).toBeNull();
    expect(response.status).toBe(200);
  });

  it("lets the public landing page at / through", async () => {
    const response = await proxy(request("/"));
    expect(response.headers.get("location")).toBeNull();
    expect(response.status).toBe(200);
  });

  it("keeps / public even when the stored refresh token is refused", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));
    const response = await proxy(request("/", { lumen_refresh: "revoked" }));
    expect(response.headers.get("location")).toBeNull();
  });

  it("treats a malformed access token as signed out", async () => {
    expect(redirectTarget(await proxy(request("/reports", { lumen_access: "not-a-jwt" })))).toBe("/login");
  });

  it("treats an expired access token without a refresh token as signed out", async () => {
    const expired = { lumen_access: fakeJwt({ exp: inMinutes(-5) }) };
    expect(redirectTarget(await proxy(request("/reports", expired)))).toBe("/login");
  });
});

describe("proxy: roles", () => {
  it("lets any signed-in role reach the report pages", async () => {
    for (const role of ["ADMIN", "MANAGER", "USER"]) {
      const response = await proxy(request("/reports", asRole(role)));
      expect(response.headers.get("location")).toBeNull();
    }
  });

  it("admin routes redirect USER to /reports", async () => {
    for (const path of ["/admin/reports", "/admin/groups", "/admin/users", "/admin/refresh", "/admin/audit"]) {
      expect(redirectTarget(await proxy(request(path, asRole("USER"))))).toBe("/reports");
    }
  });

  it("MANAGER reaches the admin screens except users", async () => {
    for (const path of ["/admin/reports", "/admin/groups", "/admin/refresh", "/admin/audit"]) {
      expect((await proxy(request(path, asRole("MANAGER")))).headers.get("location")).toBeNull();
    }
    expect(redirectTarget(await proxy(request("/admin/users", asRole("MANAGER"))))).toBe("/reports");
  });

  it("ADMIN reaches every admin screen", async () => {
    for (const path of ["/admin/users", "/admin/audit"]) {
      expect((await proxy(request(path, asRole("ADMIN")))).headers.get("location")).toBeNull();
    }
  });
});

describe("proxy: silent refresh", () => {
  // A new refresh token per test: the proxy shares one answer per refresh token for a few seconds.
  let counter = 0;
  let stale: Record<string, string>;
  beforeEach(() => {
    stale = { lumen_access: fakeJwt({ role: "USER", exp: inMinutes(-1) }), lumen_refresh: `old-refresh-${++counter}` };
  });
  const fresh = () => ({ accessToken: fakeJwt({ role: "USER", exp: inMinutes(15) }), refreshToken: "new-refresh" });
  const cookieHeaders = (response: Response) => response.headers.getSetCookie().join("\n");

  it("exchanges the refresh token when the access token has expired and sets httpOnly cookies", async () => {
    const pair = fresh();
    fetchMock.mockResolvedValue(new Response(JSON.stringify(pair), { status: 201 }));

    const response = await proxy(request("/reports", stale));

    expect(response.headers.get("location")).toBeNull();
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/auth\/refresh$/);
    expect(JSON.parse(init.body)).toEqual({ refreshToken: stale.lumen_refresh });
    const setCookie = cookieHeaders(response);
    expect(setCookie).toContain(`lumen_access=${pair.accessToken}`);
    expect(setCookie).toContain("lumen_refresh=new-refresh");
    expect(setCookie.match(/HttpOnly/gi)).toHaveLength(2);
    expect(setCookie).toMatch(/SameSite=lax/i);
  });

  it("sends the refreshed access token on to the page being rendered", async () => {
    const pair = fresh();
    fetchMock.mockResolvedValue(new Response(JSON.stringify(pair), { status: 201 }));

    const response = await proxy(request("/reports", stale));

    const forwarded = response.headers.get("x-middleware-request-cookie") ?? "";
    expect(forwarded).toContain(`lumen_access=${pair.accessToken}`);
  });

  it("refreshes only once when several requests arrive with the same stale cookies", async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify(fresh()), { status: 201 }));

    const responses = await Promise.all([proxy(request("/reports", stale)), proxy(request("/reports", stale)), proxy(request("/reports", stale))]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    for (const response of responses) expect(cookieHeaders(response)).toContain("lumen_refresh=new-refresh");
  });

  it("sends the visitor to /login and clears the cookies when the refresh token is refused", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 }));

    const response = await proxy(request("/reports", { ...stale, lumen_refresh: "revoked" }));

    expect(redirectTarget(response)).toBe("/login");
    const setCookie = cookieHeaders(response);
    expect(setCookie).toMatch(/lumen_access=;/);
    expect(setCookie).toMatch(/lumen_refresh=;/);
  });

  it("does not drop the session when the API is merely unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    const response = await proxy(request("/reports", { ...stale, lumen_refresh: "still-valid" }));

    expect(redirectTarget(response)).toBe("/login");
    expect(cookieHeaders(response)).not.toMatch(/lumen_refresh=;/);
  });
});
