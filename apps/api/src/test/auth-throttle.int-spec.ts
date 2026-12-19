import request from "supertest";
import { createTestApp, createUser, TestContext } from "./helpers";

describe("authentication rate limit", () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp({ env: { THROTTLE_AUTH_LIMIT: "5" } });
    await ctx.reset();
    await createUser(ctx.db, { email: "ana@example.com" });
  });
  afterAll(async () => {
    await ctx.close();
  });

  it("6th failed login within the window returns 429", async () => {
    const attempt = () =>
      request(ctx.app.getHttpServer()).post("/auth/login").send({ email: "ana@example.com", password: "wrong-password" });

    for (let i = 0; i < 5; i++) await attempt().expect(401);

    await attempt().expect(429);
  });
});
