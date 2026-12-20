import { describe, expect, it } from "vitest";
import { ROLES, createUserSchema, loginSchema, scheduleSchema } from "./index";

describe("shared schemas", () => {
  it("ROLES lists the three roles in order", () => {
    expect([...ROLES]).toEqual(["ADMIN", "MANAGER", "USER"]);
  });

  it("loginSchema rejects invalid email", () => {
    const result = loginSchema.safeParse({ email: "not-an-email", password: "whatever" });
    expect(result.success).toBe(false);
  });

  it("createUserSchema rejects password shorter than 12 chars", () => {
    const result = createUserSchema.safeParse({
      name: "Ana Lima",
      email: "ana@example.com",
      password: "short-pass1",
      role: "USER",
    });
    expect(result.success).toBe(false);
  });

  it("createUserSchema rejects role outside ROLES", () => {
    const result = createUserSchema.safeParse({
      name: "Ana Lima",
      email: "ana@example.com",
      password: "a-long-enough-pass",
      role: "OWNER",
    });
    expect(result.success).toBe(false);
  });

  it("scheduleSchema keeps daily and weekly working with the old shape and fills the new fields", () => {
    expect(scheduleSchema.parse({ frequency: "daily", hour: 6 })).toEqual({ frequency: "daily", hour: 6, minute: 0, interval: 1 });
    expect(scheduleSchema.safeParse({ frequency: "weekly", hour: 6 }).success).toBe(true);
    expect(scheduleSchema.safeParse({ frequency: "hourly", hour: 6 }).success).toBe(false);
  });

  it("scheduleSchema takes a weekday (0 = Sunday) for weekly only, and drops it for the other modes", () => {
    expect(scheduleSchema.parse({ frequency: "weekly", hour: 6, weekday: 1 })).toMatchObject({ frequency: "weekly", weekday: 1 });
    expect(scheduleSchema.safeParse({ frequency: "weekly", hour: 6, weekday: 7 }).success).toBe(false);
    expect(scheduleSchema.safeParse({ frequency: "weekly", hour: 6, weekday: -1 }).success).toBe(false);
    expect(scheduleSchema.parse({ frequency: "daily", hour: 6, weekday: 3 }).weekday).toBeUndefined();
  });

  it("scheduleSchema accepts minutes, hours and days with their own limits", () => {
    expect(scheduleSchema.safeParse({ frequency: "minutes", interval: 5 }).success).toBe(true);
    expect(scheduleSchema.safeParse({ frequency: "minutes", interval: 4 }).success).toBe(false);
    expect(scheduleSchema.safeParse({ frequency: "hours", interval: 1, minute: 59 }).success).toBe(true);
    expect(scheduleSchema.safeParse({ frequency: "hours", interval: 1, minute: 60 }).success).toBe(false);
    expect(scheduleSchema.safeParse({ frequency: "days", interval: 60, hour: 3, minute: 30 }).success).toBe(true);
    expect(scheduleSchema.safeParse({ frequency: "days", interval: 61 }).success).toBe(false);
    expect(scheduleSchema.safeParse({ frequency: "daily", interval: 2 }).success).toBe(false);
  });
});
