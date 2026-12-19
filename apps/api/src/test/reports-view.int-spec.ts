import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../app.module";
import { reportUserPermissions, reports } from "../db/schema";
import { createTestApp, loginAs, TestContext, TEST_DATABASE_URL } from "./helpers";

describe("report view endpoint", () => {
  let ctx: TestContext;
  const http = () => request(ctx.app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.close();
  });
  beforeEach(async () => {
    await ctx.reset();
  });

  it("GET /reports/:id/view returns the simulated view model for a permitted user", async () => {
    const user = await loginAs(ctx, "USER");
    const [report] = await ctx.db.insert(reports).values({ name: "Pipeline", externalRef: "sales-pipeline" }).returning();
    await ctx.db.insert(reportUserPermissions).values({ reportId: report.id, userId: user.userId });

    const res = await http().get(`/reports/${report.id}/view`).set(auth(user.token)).expect(200);

    expect(res.body).toMatchObject({ title: "Pipeline", simulated: true, lastRefreshedAt: null });
    expect(res.body.widgets.length).toBeGreaterThanOrEqual(3);
  });

  it("GET /reports/:id/view returns 404 without permission, like an unknown report", async () => {
    const user = await loginAs(ctx, "USER");
    const [report] = await ctx.db.insert(reports).values({ name: "Hidden" }).returning();

    const denied = await http().get(`/reports/${report.id}/view`).set(auth(user.token)).expect(404);
    const unknown = await http()
      .get("/reports/00000000-0000-4000-8000-000000000000/view")
      .set(auth(user.token))
      .expect(404);

    expect(denied.body).toEqual(unknown.body);
  });

  it("MANAGER can view a deactivated report", async () => {
    const manager = await loginAs(ctx, "MANAGER");
    const [report] = await ctx.db.insert(reports).values({ name: "Old", isActive: false }).returning();

    await http().get(`/reports/${report.id}/view`).set(auth(manager.token)).expect(200);
  });

  it("an unknown REPORT_PROVIDER value makes the application fail to start", async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    process.env.REPORT_PROVIDER = "nope";
    try {
      await expect(Test.createTestingModule({ imports: [AppModule] }).compile()).rejects.toThrow(/REPORT_PROVIDER/);
    } finally {
      delete process.env.REPORT_PROVIDER;
    }
  });
});
