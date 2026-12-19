import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
const deleted: string[] = [];
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => {
      deleted.push(name);
      jar.delete(name);
    },
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
}));

import { signOut } from "./auth";

const fetchMock = vi.fn();

beforeEach(() => {
  jar.clear();
  deleted.length = 0;
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  jar.set("lumen_access", "access-token");
  jar.set("lumen_refresh", "refresh-token");
});

describe("signOut", () => {
  it("revokes the refresh token at the API, clears both cookies and goes to /login", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }));

    await expect(signOut()).rejects.toThrow("NEXT_REDIRECT:/login");

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/auth\/logout$/);
    expect(JSON.parse(init.body)).toEqual({ refreshToken: "refresh-token" });
    expect(deleted.sort()).toEqual(["lumen_access", "lumen_refresh"]);
  });

  it("still signs the visitor out locally when the API cannot be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    await expect(signOut()).rejects.toThrow("NEXT_REDIRECT:/login");

    expect(deleted.sort()).toEqual(["lumen_access", "lumen_refresh"]);
  });

  it("does not call the API when there is no refresh token", async () => {
    jar.delete("lumen_refresh");

    await expect(signOut()).rejects.toThrow("NEXT_REDIRECT:/login");

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
