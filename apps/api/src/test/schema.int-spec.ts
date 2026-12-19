import { eq } from "drizzle-orm";
import {
  groupMembers,
  groups,
  refreshRuns,
  refreshSchedules,
  reportGroupPermissions,
  reportUserPermissions,
  reports,
  users,
} from "../db/schema";
import { createTestApp, TestContext } from "./helpers";

describe("database schema", () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.close();
  });
  beforeEach(async () => {
    await ctx.reset();
  });

  it("users.email is unique (case-insensitive)", async () => {
    await ctx.db.insert(users).values({ name: "Ana", email: "Ana@Example.com", passwordHash: "x", role: "USER" });
    await expect(
      ctx.db.insert(users).values({ name: "Ana 2", email: "ana@example.com", passwordHash: "x", role: "USER" }),
    ).rejects.toThrow();
  });

  it("deleting a group cascades group members and report group permissions", async () => {
    const [user] = await ctx.db.insert(users).values({ name: "Ana", email: "ana@example.com", passwordHash: "x", role: "USER" }).returning();
    const [group] = await ctx.db.insert(groups).values({ name: "Comercial" }).returning();
    const [report] = await ctx.db.insert(reports).values({ name: "Pipeline" }).returning();
    await ctx.db.insert(groupMembers).values({ groupId: group.id, userId: user.id });
    await ctx.db.insert(reportGroupPermissions).values({ reportId: report.id, groupId: group.id });

    await ctx.db.delete(groups).where(eq(groups.id, group.id));

    expect(await ctx.db.select().from(groupMembers)).toHaveLength(0);
    expect(await ctx.db.select().from(reportGroupPermissions)).toHaveLength(0);
  });

  it("deleting a report cascades permissions, schedules and runs", async () => {
    const [user] = await ctx.db.insert(users).values({ name: "Ana", email: "ana@example.com", passwordHash: "x", role: "USER" }).returning();
    const [group] = await ctx.db.insert(groups).values({ name: "Comercial" }).returning();
    const [report] = await ctx.db.insert(reports).values({ name: "Pipeline" }).returning();
    await ctx.db.insert(reportGroupPermissions).values({ reportId: report.id, groupId: group.id });
    await ctx.db.insert(reportUserPermissions).values({ reportId: report.id, userId: user.id });
    await ctx.db.insert(refreshSchedules).values({ reportId: report.id, frequency: "daily", hour: 6, nextRunAt: new Date() });
    await ctx.db.insert(refreshRuns).values({ reportId: report.id, status: "succeeded", simulated: true, trigger: "manual" });

    await ctx.db.delete(reports).where(eq(reports.id, report.id));

    expect(await ctx.db.select().from(reportGroupPermissions)).toHaveLength(0);
    expect(await ctx.db.select().from(reportUserPermissions)).toHaveLength(0);
    expect(await ctx.db.select().from(refreshSchedules)).toHaveLength(0);
    expect(await ctx.db.select().from(refreshRuns)).toHaveLength(0);
  });
});
