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

  it("scheduleSchema accepts daily and weekly and rejects hourly", () => {
    expect(scheduleSchema.safeParse({ frequency: "daily", hour: 6 }).success).toBe(true);
    expect(scheduleSchema.safeParse({ frequency: "weekly", hour: 6 }).success).toBe(true);
    expect(scheduleSchema.safeParse({ frequency: "hourly", hour: 6 }).success).toBe(false);
  });
});
