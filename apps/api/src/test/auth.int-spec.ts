import request from "supertest";
import { AuthService } from "../auth/auth.service";
import { refreshTokens } from "../db/schema";
import { createTestApp, createUser, TestContext } from "./helpers";

describe("authentication", () => {
  let ctx: TestContext;
  const http = () => request(ctx.app.getHttpServer());

  const login = (email = "ana@example.com", password = "correct-horse-battery") =>
    http().post("/auth/login").send({ email, password });

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.close();
  });
  beforeEach(async () => {
    await ctx.reset();
    await createUser(ctx.db, { email: "ana@example.com", role: "USER" });
  });

  it("login returns an access token and a refresh token", async () => {
    const res = await login().expect(201);

    expect(typeof res.body.accessToken).toBe("string");
    expect(typeof res.body.refreshToken).toBe("string");
  });

  it("login with wrong password returns 401 and does not reveal whether the email exists", async () => {
    const wrongPassword = await login("ana@example.com", "not-the-password").expect(401);
    const unknownEmail = await login("nobody@example.com", "not-the-password").expect(401);

    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it("refresh returns a new pair and invalidates the old refresh token", async () => {
    const first = (await login()).body;

    const rotated = await http().post("/auth/refresh").send({ refreshToken: first.refreshToken }).expect(201);
    expect(rotated.body.refreshToken).not.toBe(first.refreshToken);

    await http().post("/auth/refresh").send({ refreshToken: first.refreshToken }).expect(401);
  });

  it("replaying a rotated refresh token returns 401 and revokes the whole session", async () => {
    const first = (await login()).body;
    const rotated = (await http().post("/auth/refresh").send({ refreshToken: first.refreshToken })).body;

    await http().post("/auth/refresh").send({ refreshToken: first.refreshToken }).expect(401);

    // the legitimate holder's newest token is dead too
    await http().post("/auth/refresh").send({ refreshToken: rotated.refreshToken }).expect(401);
  });

  it("logout revokes the refresh token", async () => {
    const { refreshToken } = (await login()).body;

    await http().post("/auth/logout").send({ refreshToken }).expect(201);

    await http().post("/auth/refresh").send({ refreshToken }).expect(401);
  });

  it("expired refresh tokens are deleted by the cleanup routine", async () => {
    const { refreshToken } = (await login()).body;
    await ctx.db.update(refreshTokens).set({ expiresAt: new Date(Date.now() - 1000) });

    const removed = await ctx.app.get(AuthService).cleanupExpiredTokens();

    expect(removed).toBe(1);
    expect(await ctx.db.select().from(refreshTokens)).toHaveLength(0);
    await http().post("/auth/refresh").send({ refreshToken }).expect(401);
  });

  it("GET /auth/me returns the current user with a valid access token and 401 without one", async () => {
    const { accessToken } = (await login()).body;

    const me = await http().get("/auth/me").set("Authorization", `Bearer ${accessToken}`).expect(200);
    expect(me.body).toMatchObject({ email: "ana@example.com", role: "USER" });
    expect(me.body.passwordHash).toBeUndefined();

    await http().get("/auth/me").expect(401);
  });

  it("rejects malformed login and refresh bodies with 400", async () => {
    await http().post("/auth/login").send({ email: "not-an-email", password: "x" }).expect(400);
    await http().post("/auth/refresh").send({}).expect(400);
  });
});
