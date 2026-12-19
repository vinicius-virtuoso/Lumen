import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
const written: Array<{ name: string; value: string; httpOnly?: boolean; sameSite?: string }> = [];
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (cookie: { name: string; value: string }) => {
      written.push(cookie);
      jar.set(cookie.name, cookie.value);
    },
    delete: (name: string) => void jar.delete(name),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
}));

import { demoSignIn, signIn } from "./auth";

const fetchMock = vi.fn();
const pair = { accessToken: "access-1", refreshToken: "refresh-1" };
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

beforeEach(() => {
  jar.clear();
  written.length = 0;
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

describe("signIn", () => {
  it("logs in at the API, stores both tokens as httpOnly cookies and goes to /reports", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(pair), { status: 201 }));

    await expect(signIn(null, form({ email: "ana@example.com", password: "correct horse battery" }))).rejects.toThrow("NEXT_REDIRECT:/reports");

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/auth\/login$/);
    expect(JSON.parse(init.body)).toEqual({ email: "ana@example.com", password: "correct horse battery" });
    expect(written.map((c) => [c.name, c.value, c.httpOnly])).toEqual([
      ["lumen_access", "access-1", true],
      ["lumen_refresh", "refresh-1", true],
    ]);
  });

  it("answers wrong credentials with a message and stores nothing", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ message: "Invalid credentials" }), { status: 401 }));

    const state = await signIn(null, form({ email: "ana@example.com", password: "wrong password!" }));

    expect(state).toEqual({ error: "E-mail ou senha incorretos." });
    expect(written).toHaveLength(0);
  });

  it("asks the visitor to wait when the API rate-limits the login", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ message: "ThrottlerException" }), { status: 429 }));

    const state = await signIn(null, form({ email: "ana@example.com", password: "whatever12345" }));

    expect(state?.error).toMatch(/muitas tentativas/i);
  });

  it("rejects an empty form without calling the API", async () => {
    const state = await signIn(null, form({ email: "", password: "" }));

    expect(state?.error).toMatch(/e-mail e senha/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says so when the API cannot be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    const state = await signIn(null, form({ email: "ana@example.com", password: "whatever12345" }));

    expect(state?.error).toMatch(/não foi possível/i);
  });
});

describe("demoSignIn", () => {
  it("asks the API for a demo session of the chosen role and goes to /reports", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(pair), { status: 201 }));

    await expect(demoSignIn(null, form({ role: "MANAGER" }))).rejects.toThrow("NEXT_REDIRECT:/reports");

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/auth\/demo$/);
    expect(JSON.parse(init.body)).toEqual({ role: "MANAGER" });
    expect(written.map((c) => c.name)).toEqual(["lumen_access", "lumen_refresh"]);
  });

  it("refuses a role that is not one of the three, without calling the API", async () => {
    const state = await demoSignIn(null, form({ role: "SUPERUSER" }));

    expect(state?.error).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("explains that the demo is off when the API answers 404", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ message: "Not Found" }), { status: 404 }));

    const state = await demoSignIn(null, form({ role: "ADMIN" }));

    expect(state?.error).toMatch(/demonstração/i);
    expect(written).toHaveLength(0);
  });
});
