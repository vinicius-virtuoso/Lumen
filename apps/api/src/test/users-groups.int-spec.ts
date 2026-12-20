import request from "supertest";
import { auditLog } from "../db/schema";
import { createTestApp, createUser, loginAs, TestContext } from "./helpers";

describe("users, groups and audit", () => {
  let ctx: TestContext;
  const http = () => request(ctx.app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const newUser = (over: Record<string, unknown> = {}) => ({
    name: "Bia Souza",
    email: "bia@example.com",
    password: "a-long-enough-pass",
    role: "USER",
    ...over,
  });

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.close();
  });
  beforeEach(async () => {
    await ctx.reset();
  });

  describe("users", () => {
    it("MANAGER cannot create, promote or delete users (403)", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const target = await createUser(ctx.db, { email: "target@example.com" });

      await http().post("/users").set(auth(manager.token)).send(newUser()).expect(403);
      await http().patch(`/users/${target.id}`).set(auth(manager.token)).send({ role: "ADMIN" }).expect(403);
      await http().delete(`/users/${target.id}`).set(auth(manager.token)).expect(403);
    });

    it("MANAGER cannot change own role", async () => {
      const manager = await loginAs(ctx, "MANAGER");

      await http().patch(`/users/${manager.userId}`).set(auth(manager.token)).send({ role: "ADMIN" }).expect(403);
    });

    it("USER cannot list users or groups (403)", async () => {
      const user = await loginAs(ctx, "USER");

      await http().get("/users").set(auth(user.token)).expect(403);
      await http().get("/groups").set(auth(user.token)).expect(403);
    });

    it("ADMIN creates a user who can then log in, and the response never exposes the hash", async () => {
      const admin = await loginAs(ctx, "ADMIN");

      const created = await http().post("/users").set(auth(admin.token)).send(newUser()).expect(201);
      expect(created.body.passwordHash).toBeUndefined();
      expect(created.body).toMatchObject({ email: "bia@example.com", role: "USER" });

      await http().post("/auth/login").send({ email: "bia@example.com", password: "a-long-enough-pass" }).expect(201);
    });

    it("creating a user with an existing email (any letter case) returns 409", async () => {
      const admin = await loginAs(ctx, "ADMIN");
      await http().post("/users").set(auth(admin.token)).send(newUser()).expect(201);

      await http().post("/users").set(auth(admin.token)).send(newUser({ email: "BIA@example.com" })).expect(409);
    });

    it("ADMIN cannot delete or demote the last remaining ADMIN", async () => {
      const admin = await loginAs(ctx, "ADMIN");

      await http().patch(`/users/${admin.userId}`).set(auth(admin.token)).send({ role: "USER" }).expect(409);
      await http().delete(`/users/${admin.userId}`).set(auth(admin.token)).expect(409);
    });

    it("ADMIN can delete an ADMIN when another ADMIN remains", async () => {
      const first = await loginAs(ctx, "ADMIN");
      const second = await loginAs(ctx, "ADMIN");

      await http().delete(`/users/${second.userId}`).set(auth(first.token)).expect(204);
    });

    it("PATCH with an empty body returns the user unchanged instead of failing", async () => {
      const admin = await loginAs(ctx, "ADMIN");
      const target = await createUser(ctx.db, { email: "target@example.com", name: "Target" });

      const res = await http().patch(`/users/${target.id}`).set(auth(admin.token)).send({}).expect(200);

      expect(res.body).toMatchObject({ id: target.id, name: "Target" });
    });

    it("MANAGER can list users (read-only) without password hashes", async () => {
      const manager = await loginAs(ctx, "MANAGER");

      const res = await http().get("/users").set(auth(manager.token)).expect(200);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body.every((u: Record<string, unknown>) => u.passwordHash === undefined)).toBe(true);
    });
  });

  describe("groups", () => {
    it("MANAGER can create a group and add a member, and adding twice is harmless", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const member = await createUser(ctx.db, { email: "member@example.com" });

      const group = await http().post("/groups").set(auth(manager.token)).send({ name: "Comercial" }).expect(201);
      await http().put(`/groups/${group.body.id}/members/${member.id}`).set(auth(manager.token)).expect(200);
      await http().put(`/groups/${group.body.id}/members/${member.id}`).set(auth(manager.token)).expect(200);

      const list = await http().get("/groups").set(auth(manager.token)).expect(200);
      expect(list.body[0].members.map((m: { id: string }) => m.id)).toEqual([member.id]);
    });

    it("renaming and deleting a group works and a duplicate name returns 409", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const a = await http().post("/groups").set(auth(manager.token)).send({ name: "A" }).expect(201);
      await http().post("/groups").set(auth(manager.token)).send({ name: "B" }).expect(201);

      await http().patch(`/groups/${a.body.id}`).set(auth(manager.token)).send({ name: "B" }).expect(409);
      await http().patch(`/groups/${a.body.id}`).set(auth(manager.token)).send({ name: "A2" }).expect(200);
      await http().delete(`/groups/${a.body.id}`).set(auth(manager.token)).expect(204);
    });

    it("unknown group or user ids return 404", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const group = await http().post("/groups").set(auth(manager.token)).send({ name: "G" }).expect(201);
      const missing = "00000000-0000-4000-8000-000000000000";

      await http().put(`/groups/${missing}/members/${manager.userId}`).set(auth(manager.token)).expect(404);
      await http().put(`/groups/${group.body.id}/members/${missing}`).set(auth(manager.token)).expect(404);
    });
  });

  describe("audit", () => {
    it("adding and removing a member writes audit entries with actor and target", async () => {
      const admin = await loginAs(ctx, "ADMIN");
      const manager = await loginAs(ctx, "MANAGER");
      const member = await createUser(ctx.db, { email: "member@example.com" });
      const group = await http().post("/groups").set(auth(manager.token)).send({ name: "Comercial" }).expect(201);

      await http().put(`/groups/${group.body.id}/members/${member.id}`).set(auth(manager.token)).expect(200);
      await http().delete(`/groups/${group.body.id}/members/${member.id}`).set(auth(manager.token)).expect(204);

      const log = await http().get("/audit").set(auth(admin.token)).expect(200);
      const actions = log.body.map((e: { action: string }) => e.action);
      expect(actions).toEqual(expect.arrayContaining(["group.member_added", "group.member_removed"]));

      const added = log.body.find((e: { action: string }) => e.action === "group.member_added");
      expect(added).toMatchObject({
        actorId: manager.userId,
        targetType: "group",
        targetId: group.body.id,
        metadata: { userId: member.id },
      });
    });

    it("each entry carries the names of the group and the person involved, not only their ids", async () => {
      const admin = await loginAs(ctx, "ADMIN");
      const member = await createUser(ctx.db, { email: "nome@example.com", name: "Bia Souza" });
      const group = await http().post("/groups").set(auth(admin.token)).send({ name: "Comercial" }).expect(201);
      await http().put(`/groups/${group.body.id}/members/${member.id}`).set(auth(admin.token)).expect(200);

      const log = await http().get("/audit").set(auth(admin.token)).expect(200);
      const added = log.body.find((e: { action: string }) => e.action === "group.member_added");

      expect(added.names).toEqual({ target: "Comercial", user: "Bia Souza" });
    });

    it("keeps the names after the group and the person are deleted", async () => {
      const admin = await loginAs(ctx, "ADMIN");
      const member = await createUser(ctx.db, { email: "sai@example.com", name: "Caio Lima" });
      const group = await http().post("/groups").set(auth(admin.token)).send({ name: "Operações" }).expect(201);
      await http().put(`/groups/${group.body.id}/members/${member.id}`).set(auth(admin.token)).expect(200);
      await http().delete(`/groups/${group.body.id}`).set(auth(admin.token)).expect(204);
      await http().delete(`/users/${member.id}`).set(auth(admin.token)).expect(204);

      const log = (await http().get("/audit").set(auth(admin.token)).expect(200)).body;

      expect(log.find((e: { action: string }) => e.action === "group.member_added").names).toEqual({ target: "Operações", user: "Caio Lima" });
      expect(log.find((e: { action: string }) => e.action === "group.deleted").names).toEqual({ target: "Operações" });
      expect(log.find((e: { action: string }) => e.action === "user.deleted").names).toEqual({ target: "Caio Lima" });
    });

    it("fills in the current names for entries written before names were stored", async () => {
      const admin = await loginAs(ctx, "ADMIN");
      const group = await http().post("/groups").set(auth(admin.token)).send({ name: "Financeiro" }).expect(201);
      await ctx.db.insert(auditLog).values({ actorId: admin.userId, action: "group.renamed", targetType: "group", targetId: group.body.id, metadata: null });

      const log = (await http().get("/audit").set(auth(admin.token)).expect(200)).body;

      expect(log.find((e: { action: string }) => e.action === "group.renamed").names).toEqual({ target: "Financeiro" });
    });

    it("audit log is readable by ADMIN and MANAGER, not USER, and lists newest first", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const user = await loginAs(ctx, "USER");
      await http().post("/groups").set(auth(manager.token)).send({ name: "Um" }).expect(201);
      await http().post("/groups").set(auth(manager.token)).send({ name: "Dois" }).expect(201);

      await http().get("/audit").set(auth(user.token)).expect(403);
      const log = await http().get("/audit").set(auth(manager.token)).expect(200);

      expect(log.body[0].metadata.name).toBe("Dois");
      expect(log.body[1].metadata.name).toBe("Um");
    });
  });
});
