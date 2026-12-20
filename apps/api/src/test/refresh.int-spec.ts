import { eq } from "drizzle-orm";
import request from "supertest";
import { refreshRuns, refreshSchedules, reports } from "../db/schema";
import { RefreshResult, REPORT_PROVIDER, ReportProvider } from "../providers/report-provider";
import { RefreshService } from "../refresh/refresh.service";
import { SchedulerService } from "../refresh/scheduler.service";
import { createTestApp, loginAs, TestContext } from "./helpers";

const MISSING = "00000000-0000-4000-8000-000000000000";

describe("refresh schedules and runs", () => {
  let ctx: TestContext;
  const http = () => request(ctx.app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
  const addReport = async (name: string, isActive = true) =>
    (await ctx.db.insert(reports).values({ name, isActive }).returning())[0];
  const addSchedule = (reportId: string, nextRunAt: Date, frequency: "daily" | "weekly" | "minutes" | "hours" | "days" = "daily", hour = 6, extra: { minute?: number; interval?: number } = {}) =>
    ctx.db.insert(refreshSchedules).values({ reportId, frequency, hour, nextRunAt, ...extra });
  const runsOf = (reportId: string) => ctx.db.select().from(refreshRuns).where(eq(refreshRuns.reportId, reportId));
  const nextRunOf = async (reportId: string) =>
    (await ctx.db.select().from(refreshSchedules).where(eq(refreshSchedules.reportId, reportId)))[0].nextRunAt;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.close();
  });
  beforeEach(async () => {
    await ctx.reset();
  });

  describe("run history cleanup", () => {
    it("deletes runs older than the retention period and keeps the recent ones", async () => {
      const report = await addReport("History");
      const day = 24 * 60 * 60 * 1000;
      const now = new Date("2026-12-19T12:00:00Z");
      const run = (daysAgo: number) => ({ reportId: report.id, startedAt: new Date(now.getTime() - daysAgo * day), status: "succeeded" as const, simulated: true, trigger: "manual" as const });
      await ctx.db.insert(refreshRuns).values([run(45), run(31), run(29), run(1)]);

      const removed = await ctx.app.get(RefreshService).purgeOldRuns(now, 30);

      expect(removed).toBe(2);
      expect(await runsOf(report.id)).toHaveLength(2);
    });
  });

  describe("scheduler", () => {
    const NOW = new Date("2026-12-19T12:00:00Z");

    it("tick starts only schedules that are due and returns the count", async () => {
      const due = await addReport("Due");
      const later = await addReport("Later");
      await addSchedule(due.id, new Date("2026-12-19T06:00:00Z"));
      await addSchedule(later.id, new Date("2026-12-20T06:00:00Z"));

      const started = await ctx.app.get(SchedulerService).tick(NOW);

      expect(started).toBe(1);
      expect(await runsOf(due.id)).toHaveLength(1);
      expect(await runsOf(later.id)).toHaveLength(0);
    });

    it("a schedule runs at most once per due window (two ticks, one run)", async () => {
      const report = await addReport("Once");
      await addSchedule(report.id, new Date("2026-12-19T06:00:00Z"));
      const scheduler = ctx.app.get(SchedulerService);

      const first = await scheduler.tick(NOW);
      const second = await scheduler.tick(NOW);

      expect([first, second]).toEqual([1, 0]);
      expect(await runsOf(report.id)).toHaveLength(1);
    });

    it("concurrent ticks never start the same due schedule twice", async () => {
      const report = await addReport("Race");
      await addSchedule(report.id, new Date("2026-12-19T06:00:00Z"));
      const scheduler = ctx.app.get(SchedulerService);

      const started = await Promise.all([scheduler.tick(NOW), scheduler.tick(NOW), scheduler.tick(NOW)]);

      expect(started.reduce((a, b) => a + b, 0)).toBe(1);
      expect(await runsOf(report.id)).toHaveLength(1);
    });

    it("after a scheduled run the next run is the next slot after now, anchored to the configured hour", async () => {
      const daily = await addReport("Daily");
      const weekly = await addReport("Weekly");
      await addSchedule(daily.id, new Date("2026-12-17T06:00:00Z"), "daily");
      await addSchedule(weekly.id, new Date("2026-12-10T06:00:00Z"), "weekly");

      await ctx.app.get(SchedulerService).tick(NOW);

      expect((await nextRunOf(daily.id)).toISOString()).toBe("2026-12-20T06:00:00.000Z");
      expect((await nextRunOf(weekly.id)).toISOString()).toBe("2026-12-24T06:00:00.000Z");
    });

    it("after a run every N minutes or hours the next run is the next slot of that step after now", async () => {
      const minutes = await addReport("Minutes");
      const hours = await addReport("Hours");
      await addSchedule(minutes.id, new Date("2026-12-19T11:50:00Z"), "minutes", 0, { interval: 15 });
      await addSchedule(hours.id, new Date("2026-12-19T06:30:00Z"), "hours", 0, { minute: 30, interval: 6 });

      expect(await ctx.app.get(SchedulerService).tick(NOW)).toBe(2);

      expect((await nextRunOf(minutes.id)).toISOString()).toBe("2026-12-19T12:05:00.000Z");
      expect((await nextRunOf(hours.id)).toISOString()).toBe("2026-12-19T12:30:00.000Z");
    });

    it("scheduled runs are recorded as scheduled and simulated with the demo provider", async () => {
      const report = await addReport("Auto");
      await addSchedule(report.id, new Date("2026-12-19T06:00:00Z"));

      await ctx.app.get(SchedulerService).tick(NOW);

      const [run] = await runsOf(report.id);
      expect(run).toMatchObject({ trigger: "scheduled", status: "succeeded", simulated: true, triggeredBy: null });
    });

    it("a deactivated report is not refreshed by the scheduler", async () => {
      const report = await addReport("Inactive", false);
      await addSchedule(report.id, new Date("2026-12-19T06:00:00Z"));

      expect(await ctx.app.get(SchedulerService).tick(NOW)).toBe(0);
      expect(await runsOf(report.id)).toHaveLength(0);
    });
  });

  describe("endpoints", () => {
    it("PUT schedule stores frequency and hour and plans the first run within the next 24 hours at that hour (UTC)", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const report = await addReport("A");
      const before = Date.now();

      const res = await http()
        .put(`/reports/${report.id}/refresh/schedule`)
        .set(auth(manager.token))
        .send({ frequency: "daily", hour: 6 })
        .expect(200);

      const next = new Date(res.body.nextRunAt);
      expect(res.body).toMatchObject({ frequency: "daily", hour: 6 });
      expect(next.getUTCHours()).toBe(6);
      expect(next.getUTCMinutes()).toBe(0);
      expect(next.getTime()).toBeGreaterThan(before);
      expect(next.getTime() - before).toBeLessThanOrEqual(24 * 60 * 60 * 1000);
    });

    it("PUT schedule accepts every N minutes, every N hours at a minute and every N days, and returns them", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const report = await addReport("Flex");
      const put = (body: object) => http().put(`/reports/${report.id}/refresh/schedule`).set(auth(manager.token)).send(body);

      const minutes = await put({ frequency: "minutes", interval: 10 }).expect(200);
      expect(minutes.body).toMatchObject({ frequency: "minutes", interval: 10 });
      expect(new Date(minutes.body.nextRunAt).getTime() - Date.now()).toBeGreaterThan(9 * 60_000);

      const hours = await put({ frequency: "hours", interval: 1, minute: 20 }).expect(200);
      expect(hours.body).toMatchObject({ frequency: "hours", interval: 1, minute: 20 });
      expect(new Date(hours.body.nextRunAt).getUTCMinutes()).toBe(20);

      const days = await put({ frequency: "days", interval: 3, hour: 4, minute: 45 }).expect(200);
      expect(days.body).toMatchObject({ frequency: "days", interval: 3, hour: 4, minute: 45 });
      expect(new Date(days.body.nextRunAt).getUTCHours()).toBe(4);
      expect(new Date(days.body.nextRunAt).getUTCMinutes()).toBe(45);

      await put({ frequency: "minutes", interval: 1 }).expect(400);
    });

    it("PUT schedule weekly stores the weekday and plans the first run on that weekday (UTC)", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const report = await addReport("Weekly");

      const res = await http().put(`/reports/${report.id}/refresh/schedule`).set(auth(manager.token)).send({ frequency: "weekly", hour: 9, minute: 30, weekday: 2 }).expect(200);

      expect(res.body).toMatchObject({ frequency: "weekly", hour: 9, minute: 30, weekday: 2 });
      const next = new Date(res.body.nextRunAt);
      expect(next.getUTCDay()).toBe(2);
      expect(next.getUTCHours()).toBe(9);
      expect(next.getTime()).toBeGreaterThan(Date.now());
      await http().put(`/reports/${report.id}/refresh/schedule`).set(auth(manager.token)).send({ frequency: "weekly", hour: 9, weekday: 8 }).expect(400);
    });

    it("PUT schedule rejects hourly frequency and out-of-range hours with 400", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const report = await addReport("A");
      const put = (body: object) => http().put(`/reports/${report.id}/refresh/schedule`).set(auth(manager.token)).send(body);

      await put({ frequency: "hourly", hour: 6 }).expect(400);
      await put({ frequency: "daily", hour: 24 }).expect(400);
    });

    it("DELETE schedule removes it", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const report = await addReport("A");
      await http().put(`/reports/${report.id}/refresh/schedule`).set(auth(manager.token)).send({ frequency: "weekly", hour: 3 }).expect(200);

      await http().delete(`/reports/${report.id}/refresh/schedule`).set(auth(manager.token)).expect(204);

      const state = await http().get(`/reports/${report.id}/refresh`).set(auth(manager.token)).expect(200);
      expect(state.body.schedule).toBeNull();
    });

    it("POST run stores a simulated run and updates the report's lastRefreshedAt", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const report = await addReport("A");

      const run = await http().post(`/reports/${report.id}/refresh/run`).set(auth(manager.token)).expect(201);

      expect(run.body).toMatchObject({ status: "succeeded", simulated: true, trigger: "manual", triggeredBy: manager.userId });
      const [row] = await ctx.db.select().from(reports).where(eq(reports.id, report.id));
      expect(row.lastRefreshedAt).not.toBeNull();
    });

    it("GET refresh returns the schedule and the run history, newest first", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const report = await addReport("A");
      await http().post(`/reports/${report.id}/refresh/run`).set(auth(manager.token)).expect(201);
      await http().post(`/reports/${report.id}/refresh/run`).set(auth(manager.token)).expect(201);

      const state = await http().get(`/reports/${report.id}/refresh`).set(auth(manager.token)).expect(200);

      expect(state.body.runs).toHaveLength(2);
      expect(new Date(state.body.runs[0].startedAt).getTime()).toBeGreaterThanOrEqual(new Date(state.body.runs[1].startedAt).getTime());
    });

    it("USER gets 403 on schedule, run and history", async () => {
      const user = await loginAs(ctx, "USER");
      const report = await addReport("A");
      const base = `/reports/${report.id}/refresh`;

      await http().get(base).set(auth(user.token)).expect(403);
      await http().put(`${base}/schedule`).set(auth(user.token)).send({ frequency: "daily", hour: 6 }).expect(403);
      await http().post(`${base}/run`).set(auth(user.token)).expect(403);
    });

    it("an unknown report returns 404 on every refresh endpoint", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const base = `/reports/${MISSING}/refresh`;

      await http().get(base).set(auth(manager.token)).expect(404);
      await http().put(`${base}/schedule`).set(auth(manager.token)).send({ frequency: "daily", hour: 6 }).expect(404);
      await http().post(`${base}/run`).set(auth(manager.token)).expect(404);
    });
  });
});

describe("refresh with a failing provider", () => {
  let ctx: TestContext;
  let outcome: "failed-result" | "throws";
  const provider: ReportProvider = {
    id: "demo",
    getViewModel: async () => {
      throw new Error("not used");
    },
    refresh: async (): Promise<RefreshResult> => {
      if (outcome === "throws") throw new Error("connection refused");
      return { status: "failed", simulated: false, message: "dataset is busy", finishedAt: new Date() };
    },
  };

  beforeAll(async () => {
    ctx = await createTestApp({ overrides: [{ token: REPORT_PROVIDER, value: provider }] });
  });
  afterAll(async () => {
    await ctx.close();
  });
  beforeEach(async () => {
    await ctx.reset();
  });

  it.each([
    ["failed-result", "dataset is busy"],
    ["throws", "connection refused"],
  ] as const)("a provider that %s is stored as a failed run with the message", async (mode, message) => {
    outcome = mode;
    const manager = await loginAs(ctx, "MANAGER");
    const [report] = await ctx.db.insert(reports).values({ name: "A" }).returning();

    const run = await request(ctx.app.getHttpServer())
      .post(`/reports/${report.id}/refresh/run`)
      .set({ Authorization: `Bearer ${manager.token}` })
      .expect(201);

    expect(run.body).toMatchObject({ status: "failed", message });
    const [row] = await ctx.db.select().from(reports).where(eq(reports.id, report.id));
    expect(row.lastRefreshedAt).toBeNull();
  });
});
