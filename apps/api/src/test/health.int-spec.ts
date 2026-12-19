import request from "supertest";
import { createTestApp, TestContext } from "./helpers";

describe("GET /health", () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp({ env: { THROTTLE_GLOBAL_LIMIT: "3" } });
  });
  afterAll(async () => {
    await ctx.close();
  });

  it("answers 200 without a token, once it has reached the database", async () => {
    const response = await request(ctx.app.getHttpServer()).get("/health").expect(200);

    expect(response.body).toEqual({ status: "ok" });
  });

  it("is never rate limited, so a platform health check cannot lock itself out", async () => {
    for (let i = 0; i < 10; i++) await request(ctx.app.getHttpServer()).get("/health").expect(200);
  });
});
