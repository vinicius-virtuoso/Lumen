import { Controller, Get, UseGuards } from "@nestjs/common";
import request from "supertest";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import { seedDemoData } from "../db/seed";
import { users } from "../db/schema";
import { createTestApp, loginAs, TestContext } from "./helpers";

@Controller("_probe")
@UseGuards(JwtAuthGuard, RolesGuard)
class ProbeController {
  @Get("admin")
  @Roles("ADMIN")
  admin() {
    return { ok: true };
  }

  @Get("staff")
  @Roles("ADMIN", "MANAGER")
  staff() {
    return { ok: true };
  }

  @Get("any")
  any() {
    return { ok: true };
  }
}

describe("roles and demo accounts", () => {
  let ctx: TestContext;
  const http = () => request(ctx.app.getHttpServer());

  beforeAll(async () => {
    ctx = await createTestApp({ controllers: [ProbeController] });
  });
  afterAll(async () => {
    await ctx.close();
  });
  beforeEach(async () => {
    delete process.env.DEMO_MODE;
    await ctx.reset();
  });

  it("endpoint decorated @Roles('ADMIN') returns 403 for MANAGER and USER and 200 for ADMIN", async () => {
    const admin = await loginAs(ctx, "ADMIN");
    const manager = await loginAs(ctx, "MANAGER");
    const user = await loginAs(ctx, "USER");

    await http().get("/_probe/admin").set("Authorization", `Bearer ${admin.token}`).expect(200);
    await http().get("/_probe/admin").set("Authorization", `Bearer ${manager.token}`).expect(403);
    await http().get("/_probe/admin").set("Authorization", `Bearer ${user.token}`).expect(403);
  });

  it("endpoint with several roles admits each listed role and still rejects USER", async () => {
    const manager = await loginAs(ctx, "MANAGER");
    const user = await loginAs(ctx, "USER");

    await http().get("/_probe/staff").set("Authorization", `Bearer ${manager.token}`).expect(200);
    await http().get("/_probe/staff").set("Authorization", `Bearer ${user.token}`).expect(403);
  });

  it("endpoint without @Roles admits any authenticated user and rejects anonymous callers", async () => {
    const user = await loginAs(ctx, "USER");

    await http().get("/_probe/any").set("Authorization", `Bearer ${user.token}`).expect(200);
    await http().get("/_probe/any").expect(401);
  });

  it("POST /auth/demo returns 404 when DEMO_MODE is false", async () => {
    await seedDemoData(ctx.db);

    await http().post("/auth/demo").send({ role: "ADMIN" }).expect(404);
  });

  it("POST /auth/demo with role 'ADMIN' returns a session whose user has role ADMIN", async () => {
    process.env.DEMO_MODE = "true";
    await seedDemoData(ctx.db);

    const demo = await http().post("/auth/demo").send({ role: "ADMIN" }).expect(201);
    const me = await http().get("/auth/me").set("Authorization", `Bearer ${demo.body.accessToken}`).expect(200);

    expect(me.body.role).toBe("ADMIN");
  });

  it("POST /auth/demo rejects a role outside ROLES with 400", async () => {
    process.env.DEMO_MODE = "true";
    await seedDemoData(ctx.db);

    await http().post("/auth/demo").send({ role: "OWNER" }).expect(400);
  });

  it("seedDemoData is idempotent and creates one account per role", async () => {
    await seedDemoData(ctx.db);
    await seedDemoData(ctx.db);

    const rows = await ctx.db.select({ role: users.role }).from(users);
    expect(rows.map((r) => r.role).sort()).toEqual(["ADMIN", "MANAGER", "USER"]);
  });
});
