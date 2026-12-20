import { beforeEach, describe, expect, it, vi } from "vitest";

const apiFetch = vi.fn();
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return { ...actual, apiFetch: (...args: unknown[]) => apiFetch(...args) };
});
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));

import { ApiError } from "@/lib/api";
import {
  addGroupMember,
  createGroup,
  createUser,
  deleteGroup,
  grantPermission,
  removeGroupMember,
  revokePermission,
  runRefresh,
  saveSchedule,
  updateUserRole,
} from "./admin";

const R = "11111111-1111-4111-8111-111111111111";
const G = "22222222-2222-4222-8222-222222222222";
const U = "33333333-3333-4333-8333-333333333333";
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

beforeEach(() => {
  apiFetch.mockReset();
  revalidatePath.mockReset();
  apiFetch.mockResolvedValue(undefined);
});

describe("report permissions", () => {
  it("grants a group with PUT, then refreshes the report page", async () => {
    const result = await grantPermission(form({ reportId: R, targetType: "group", targetId: G }));

    expect(apiFetch).toHaveBeenCalledWith(`/reports/${R}/permissions/groups/${G}`, { method: "PUT" });
    expect(revalidatePath).toHaveBeenCalledWith(`/admin/reports/${R}`);
    expect(result).toEqual({ ok: true, message: expect.stringMatching(/liberad/i) });
  });

  it("grants a single user the same way", async () => {
    await grantPermission(form({ reportId: R, targetType: "user", targetId: U }));

    expect(apiFetch).toHaveBeenCalledWith(`/reports/${R}/permissions/users/${U}`, { method: "PUT" });
  });

  it("revokes with DELETE", async () => {
    const result = await revokePermission(form({ reportId: R, targetType: "user", targetId: U }));

    expect(apiFetch).toHaveBeenCalledWith(`/reports/${R}/permissions/users/${U}`, { method: "DELETE" });
    expect(result).toEqual({ ok: true, message: expect.stringMatching(/removid/i) });
  });

  it("refuses a target type other than group or user without calling the API", async () => {
    const result = await grantPermission(form({ reportId: R, targetType: "everyone", targetId: G }));

    expect(result.ok).toBe(false);
    expect(apiFetch).not.toHaveBeenCalled();
  });
});

describe("error handling", () => {
  it("turns a 403 into a message about permission and refreshes nothing", async () => {
    apiFetch.mockRejectedValue(new ApiError(403, "Forbidden resource"));

    const result = await grantPermission(form({ reportId: R, targetType: "group", targetId: G }));

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/permissão/i) });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("shows the API's reason for a 409", async () => {
    apiFetch.mockRejectedValue(new ApiError(409, "Cannot remove the last administrator"));

    const result = await updateUserRole(form({ id: U, role: "USER" }));

    expect(result).toEqual({ ok: false, error: expect.stringContaining("Cannot remove the last administrator") });
  });

  it("does not swallow an unexpected failure", async () => {
    apiFetch.mockRejectedValue(new ApiError(500, "boom"));

    await expect(deleteGroup(form({ id: G }))).rejects.toThrow("boom");
  });
});

describe("groups", () => {
  it("creates a group", async () => {
    await createGroup(form({ name: "Logística" }));

    expect(apiFetch).toHaveBeenCalledWith("/groups", { method: "POST", body: JSON.stringify({ name: "Logística" }) });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/users");
  });

  it("adds and removes a member", async () => {
    await addGroupMember(form({ groupId: G, userId: U }));
    await removeGroupMember(form({ groupId: G, userId: U }));

    expect(apiFetch).toHaveBeenNthCalledWith(1, `/groups/${G}/members/${U}`, { method: "PUT" });
    expect(apiFetch).toHaveBeenNthCalledWith(2, `/groups/${G}/members/${U}`, { method: "DELETE" });
  });

  it("deletes a group", async () => {
    await deleteGroup(form({ id: G }));

    expect(apiFetch).toHaveBeenCalledWith(`/groups/${G}`, { method: "DELETE" });
  });
});

describe("users", () => {
  it("rejects a short password without calling the API", async () => {
    const result = await createUser(form({ name: "Ana", email: "ana@example.com", password: "curta", role: "USER" }));

    expect(result).toEqual({ ok: false, error: expect.stringMatching(/senha.*12/i) });
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("creates a user with a valid form", async () => {
    const body = { name: "Ana", email: "ana@example.com", password: "uma senha bem longa", role: "MANAGER" };

    const result = await createUser(form(body));

    expect(apiFetch).toHaveBeenCalledWith("/users", { method: "POST", body: JSON.stringify(body) });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/users");
    expect(result.ok).toBe(true);
  });
});

describe("refresh", () => {
  it("saves a schedule converting the Brasília hour to the UTC the API stores", async () => {
    await saveSchedule(form({ reportId: R, frequency: "weekly", hour: "3" }));

    expect(apiFetch).toHaveBeenCalledWith(`/reports/${R}/refresh/schedule`, { method: "PUT", body: JSON.stringify({ frequency: "weekly", hour: 6, minute: 0, interval: 1 }) });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/reports");
  });

  it("saves a weekly schedule on a weekday, moving the weekday to UTC along with the hour", async () => {
    await saveSchedule(form({ reportId: R, frequency: "weekly", weekday: "1", hour: "10", minute: "30" }));
    expect(apiFetch).toHaveBeenLastCalledWith(`/reports/${R}/refresh/schedule`, { method: "PUT", body: JSON.stringify({ frequency: "weekly", hour: 13, minute: 30, interval: 1, weekday: 1 }) });

    await saveSchedule(form({ reportId: R, frequency: "weekly", weekday: "6", hour: "22" }));
    expect(apiFetch).toHaveBeenLastCalledWith(`/reports/${R}/refresh/schedule`, { method: "PUT", body: JSON.stringify({ frequency: "weekly", hour: 1, minute: 0, interval: 1, weekday: 0 }) });
  });

  it("rejects a weekday outside 0–6 without calling the API", async () => {
    const result = await saveSchedule(form({ reportId: R, frequency: "weekly", weekday: "9", hour: "3" }));

    expect(result.ok).toBe(false);
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("saves every N minutes without converting an hour, and a time-of-day schedule with its minute", async () => {
    await saveSchedule(form({ reportId: R, frequency: "minutes", interval: "15", hour: "9" }));
    expect(apiFetch).toHaveBeenLastCalledWith(`/reports/${R}/refresh/schedule`, { method: "PUT", body: JSON.stringify({ frequency: "minutes", hour: 0, minute: 0, interval: 15 }) });

    await saveSchedule(form({ reportId: R, frequency: "days", interval: "3", hour: "21", minute: "45" }));
    expect(apiFetch).toHaveBeenLastCalledWith(`/reports/${R}/refresh/schedule`, { method: "PUT", body: JSON.stringify({ frequency: "days", hour: 0, minute: 45, interval: 3 }) });
  });

  it("says the allowed interval when it is out of range, without calling the API", async () => {
    const result = await saveSchedule(form({ reportId: R, frequency: "minutes", interval: "2" }));

    expect(result).toEqual({ ok: false, error: "Use um intervalo de 5 a 720." });
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("rejects an hour outside 0–23 without calling the API", async () => {
    const result = await saveSchedule(form({ reportId: R, frequency: "daily", hour: "24" }));

    expect(result.ok).toBe(false);
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("reports a simulated manual run as simulated", async () => {
    apiFetch.mockResolvedValue({ status: "succeeded", simulated: true });

    const result = await runRefresh(form({ reportId: R }));

    expect(apiFetch).toHaveBeenCalledWith(`/reports/${R}/refresh/run`, { method: "POST" });
    expect(result).toEqual({ ok: true, message: expect.stringMatching(/simulada/i) });
  });

  it("reports a failed run as an error with the provider's message", async () => {
    apiFetch.mockResolvedValue({ status: "failed", simulated: false, message: "dataset is busy" });

    const result = await runRefresh(form({ reportId: R }));

    expect(result).toEqual({ ok: false, error: expect.stringContaining("dataset is busy") });
  });
});
