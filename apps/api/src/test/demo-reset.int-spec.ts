import { SchedulerRegistry } from "@nestjs/schedule";
import { eq } from "drizzle-orm";
import request from "supertest";
import { DemoResetService } from "../demo/demo-reset.service";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, DEMO_REPORTS, seedDemoData } from "../db/seed";
import {
  groupMembers,
  groups,
  refreshSchedules,
  refreshTokens,
  reportGroupPermissions,
  reportUserPermissions,
  reports,
  users,
} from "../db/schema";
import { createTestApp, TestContext } from "./helpers";

describe("demo reset", () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp({ env: { DEMO_MODE: "true", DEMO_RESET_INTERVAL_HOURS: "6" } });
  });
  afterAll(async () => {
    delete process.env.DEMO_MODE;
    await ctx.close();
  });
  beforeEach(async () => {
    process.env.DEMO_MODE = "true";
    await ctx.reset();
    await seedDemoData(ctx.db);
  });

  const snapshot = async () => ({
    users: (await ctx.db.select({ email: users.email, role: users.role }).from(users)).sort((a, b) => a.email.localeCompare(b.email)),
    groups: (await ctx.db.select({ name: groups.name }).from(groups)).map((g) => g.name).sort(),
    reports: (await ctx.db.select({ name: reports.name, key: reports.externalRef, active: reports.isActive }).from(reports)).sort((a, b) => a.name.localeCompare(b.name)),
    groupGrants: (await ctx.db.select().from(reportGroupPermissions)).length,
    userGrants: (await ctx.db.select().from(reportUserPermissions)).length,
    members: (await ctx.db.select().from(groupMembers)).length,
    schedules: (await ctx.db.select().from(refreshSchedules)).length,
  });

  describe("first start with an empty database", () => {
    it("seeds the demo accounts and reports when nothing is there yet", async () => {
      await ctx.reset();

      const seeded = await ctx.app.get(DemoResetService).seedIfEmpty();

      expect(seeded).toBe(true);
      expect((await ctx.db.select({ email: users.email }).from(users)).map((u) => u.email).sort()).toEqual(Object.values(DEMO_ACCOUNTS).map((a) => a.email).sort());
      expect((await ctx.db.select().from(reports)).length).toBe(DEMO_REPORTS.length);
    });

    it("leaves a database that already has users alone", async () => {
      await ctx.reset();
      await ctx.db.insert(users).values({ name: "Real", email: "real@example.com", passwordHash: "x", role: "ADMIN" });

      const seeded = await ctx.app.get(DemoResetService).seedIfEmpty();

      expect(seeded).toBe(false);
      expect(await ctx.db.select().from(users)).toHaveLength(1);
    });

    it("does nothing outside demo mode", async () => {
      await ctx.reset();
      process.env.DEMO_MODE = "false";

      const seeded = await ctx.app.get(DemoResetService).seedIfEmpty();

      expect(seeded).toBe(false);
      expect(await ctx.db.select().from(users)).toHaveLength(0);
    });
  });

  it("reset restores seeded users, groups, reports and permissions after they were modified", async () => {
    const baseline = await snapshot();
    // vandalise: delete a group, deactivate a report, add a user and a report, promote the demo user
    await ctx.db.delete(groups).where(eq(groups.name, "Comercial"));
    await ctx.db.update(reports).set({ isActive: false });
    await ctx.db.insert(reports).values({ name: "Vandal report" });
    await ctx.db.update(users).set({ role: "ADMIN" }).where(eq(users.email, DEMO_ACCOUNTS.USER.email));
    await ctx.db.insert(users).values({ name: "Intruder", email: "intruder@example.com", passwordHash: "x", role: "ADMIN" });

    await ctx.app.get(DemoResetService).reset();

    expect(await snapshot()).toEqual(baseline);
  });

  it("the seed gives two sample reports a schedule so the demo shows one", async () => {
    const rows = await ctx.db
      .select({ key: reports.externalRef, frequency: refreshSchedules.frequency, hour: refreshSchedules.hour })
      .from(refreshSchedules)
      .innerJoin(reports, eq(reports.id, refreshSchedules.reportId));

    expect(rows.sort((a, b) => String(a.key).localeCompare(String(b.key)))).toEqual([
      { key: "cash-flow", frequency: "weekly", hour: 3 },
      { key: "sales-pipeline", frequency: "daily", hour: 6 },
    ]);
    expect(DEMO_REPORTS).toHaveLength(4);
  });

  it("reset invalidates existing refresh tokens", async () => {
    const demo = await request(ctx.app.getHttpServer())
      .post("/auth/login")
      .send({ email: DEMO_ACCOUNTS.ADMIN.email, password: DEMO_PASSWORD })
      .expect(201);
    expect(await ctx.db.select().from(refreshTokens)).toHaveLength(1);

    await ctx.app.get(DemoResetService).reset();

    expect(await ctx.db.select().from(refreshTokens)).toHaveLength(0);
    await request(ctx.app.getHttpServer()).post("/auth/refresh").send({ refreshToken: demo.body.refreshToken }).expect(401);
  });

  it("reset refuses to run when DEMO_MODE is not true and leaves the data alone", async () => {
    await ctx.db.insert(reports).values({ name: "Precious data" });
    const before = await snapshot();
    process.env.DEMO_MODE = "false";

    await expect(ctx.app.get(DemoResetService).reset()).rejects.toThrow(/DEMO_MODE/);

    expect(await snapshot()).toEqual({ ...before });
    expect((await ctx.db.select().from(reports).where(eq(reports.name, "Precious data"))).length).toBe(1);
  });

  it("an interval named demo-reset is registered when DEMO_MODE is true", () => {
    expect(ctx.app.get(SchedulerRegistry).getIntervals()).toContain("demo-reset");
  });
});

describe("demo reset outside demo mode", () => {
  it("registers no interval when DEMO_MODE is not true", async () => {
    const other = await createTestApp({ env: { DEMO_MODE: "false" } });
    try {
      expect(other.app.get(SchedulerRegistry).getIntervals()).not.toContain("demo-reset");
    } finally {
      await other.close();
    }
  });
});
