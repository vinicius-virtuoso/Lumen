import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined) }),
}));

import { ApiError, apiFetch } from "./api";

const fetchMock = vi.fn();

beforeEach(() => {
  jar.clear();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("apiFetch", () => {
  it("sends the access token and parses a JSON answer", async () => {
    jar.set("lumen_access", "token-1");
    fetchMock.mockResolvedValue(new Response(JSON.stringify([{ id: "a" }]), { status: 200 }));

    const data = await apiFetch<Array<{ id: string }>>("/reports");

    expect(data).toEqual([{ id: "a" }]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toMatch(/\/reports$/);
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer token-1");
  });

  it("returns undefined for a 200 with an empty body (the API's PUT and DELETE routes)", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 200 }));

    await expect(apiFetch("/reports/r/permissions/groups/g", { method: "PUT" })).resolves.toBeUndefined();
  });

  it("returns undefined for a 204", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(apiFetch("/groups/g", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("declares a JSON body as JSON", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 201 }));

    await apiFetch("/groups", { method: "POST", body: JSON.stringify({ name: "x" }) });

    expect(new Headers(fetchMock.mock.calls[0][1].headers).get("Content-Type")).toBe("application/json");
  });

  it("throws an ApiError carrying the status and the API's message", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ message: "Group name already in use" }), { status: 409 }));

    await expect(apiFetch("/groups", { method: "POST", body: "{}" })).rejects.toMatchObject({ status: 409, message: "Group name already in use" });
    await expect(apiFetch("/groups")).rejects.toBeInstanceOf(ApiError);
  });

  it("still throws an ApiError when an error answer has no JSON body", async () => {
    fetchMock.mockResolvedValue(new Response("<html>bad gateway</html>", { status: 502, statusText: "Bad Gateway" }));

    await expect(apiFetch("/reports")).rejects.toMatchObject({ status: 502, message: "Bad Gateway" });
  });
});
