import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeJwt, inMinutes } from "@/test/tokens";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined) }),
}));

import { getSession } from "./session";

describe("getSession", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    jar.clear();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns null without cookies and never calls the API", async () => {
    expect(await getSession()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("asks the API who the token belongs to and returns the user and role the API reports", async () => {
    const token = fakeJwt({ sub: "claimed-id", role: "ADMIN", exp: inMinutes(10) });
    jar.set("lumen_access", token);
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ id: "real-id", name: "Gestora", email: "g@example.com", role: "MANAGER" }), { status: 200 }),
    );

    const session = await getSession();

    expect(session).toEqual({ userId: "real-id", role: "MANAGER", name: "Gestora", email: "g@example.com" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/auth\/me$/);
    expect(init.headers.Authorization).toBe(`Bearer ${token}`);
  });

  it("returns null when the API rejects the token", async () => {
    jar.set("lumen_access", fakeJwt({ exp: inMinutes(10) }));
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 }));

    expect(await getSession()).toBeNull();
  });

  it("returns null when the API cannot be reached", async () => {
    jar.set("lumen_access", fakeJwt({ exp: inMinutes(10) }));
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    expect(await getSession()).toBeNull();
  });
});
