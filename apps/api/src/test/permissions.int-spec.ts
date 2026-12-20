import request from "supertest";
import { PermissionsService } from "../reports/permissions.service";
import { groupMembers, groups, reportGroupPermissions, reportUserPermissions, reports } from "../db/schema";
import { createTestApp, createUser, loginAs, TestContext } from "./helpers";

const MISSING = "00000000-0000-4000-8000-000000000000";

describe("reports and permissions", () => {
  let ctx: TestContext;
  const http = () => request(ctx.app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const addReport = async (name: string, isActive = true) =>
    (await ctx.db.insert(reports).values({ name, isActive }).returning())[0];
  const addGroup = async (name: string) => (await ctx.db.insert(groups).values({ name }).returning())[0];
  const visibleNames = async (token: string) =>
    (await http().get("/reports").set(auth(token)).expect(200)).body.map((r: { name: string }) => r.name).sort();

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.close();
  });
  beforeEach(async () => {
    await ctx.reset();
  });

  describe("visibility", () => {
    it("USER sees only reports granted by group or individually", async () => {
      const user = await loginAs(ctx, "USER");
      const [viaGroup, viaUser, none, otherGroupOnly] = await Promise.all(["A", "B", "C", "D"].map((n) => addReport(n)));
      const mine = await addGroup("Mine");
      const other = await addGroup("Other");
      await ctx.db.insert(groupMembers).values({ groupId: mine.id, userId: user.userId });
      await ctx.db.insert(reportGroupPermissions).values({ reportId: viaGroup.id, groupId: mine.id });
      await ctx.db.insert(reportUserPermissions).values({ reportId: viaUser.id, userId: user.userId });
      await ctx.db.insert(reportGroupPermissions).values({ reportId: otherGroupOnly.id, groupId: other.id });

      expect(await visibleNames(user.token)).toEqual(["A", "B"]);
      await http().get(`/reports/${none.id}`).set(auth(user.token)).expect(404);
    });

    it("access via two groups plus individual survives removing one source and ends only when the last is removed", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const user = await loginAs(ctx, "USER");
      const report = await addReport("Pipeline");
      const g1 = await addGroup("G1");
      const g2 = await addGroup("G2");
      await ctx.db.insert(groupMembers).values([
        { groupId: g1.id, userId: user.userId },
        { groupId: g2.id, userId: user.userId },
      ]);
      const perms = `/reports/${report.id}/permissions`;
      await http().put(`${perms}/groups/${g1.id}`).set(auth(manager.token)).expect(200);
      await http().put(`${perms}/groups/${g2.id}`).set(auth(manager.token)).expect(200);
      await http().put(`${perms}/users/${user.userId}`).set(auth(manager.token)).expect(200);
      const canOpen = (status: number) => http().get(`/reports/${report.id}`).set(auth(user.token)).expect(status);

      await canOpen(200);
      await http().delete(`${perms}/groups/${g1.id}`).set(auth(manager.token)).expect(204);
      await canOpen(200);
      await http().delete(`${perms}/users/${user.userId}`).set(auth(manager.token)).expect(204);
      await canOpen(200);
      await http().delete(`${perms}/groups/${g2.id}`).set(auth(manager.token)).expect(204);
      await canOpen(404);
    });

    it("GET /reports/:id without permission returns the same 404 body as a nonexistent id", async () => {
      const user = await loginAs(ctx, "USER");
      const hidden = await addReport("Hidden");

      const noPermission = await http().get(`/reports/${hidden.id}`).set(auth(user.token)).expect(404);
      const nonexistent = await http().get(`/reports/${MISSING}`).set(auth(user.token)).expect(404);

      expect(noPermission.body).toEqual(nonexistent.body);
    });

    it("deactivated report is hidden from USER with permission and visible to ADMIN and MANAGER", async () => {
      const user = await loginAs(ctx, "USER");
      const admin = await loginAs(ctx, "ADMIN");
      const manager = await loginAs(ctx, "MANAGER");
      const report = await addReport("Old", false);
      await ctx.db.insert(reportUserPermissions).values({ reportId: report.id, userId: user.userId });

      expect(await visibleNames(user.token)).toEqual([]);
      await http().get(`/reports/${report.id}`).set(auth(user.token)).expect(404);
      expect(await visibleNames(admin.token)).toEqual(["Old"]);
      await http().get(`/reports/${report.id}`).set(auth(manager.token)).expect(200);
    });

    it("ADMIN and MANAGER see every report without any grant", async () => {
      const admin = await loginAs(ctx, "ADMIN");
      const manager = await loginAs(ctx, "MANAGER");
      await Promise.all(["A", "B"].map((n) => addReport(n)));

      expect(await visibleNames(admin.token)).toEqual(["A", "B"]);
      expect(await visibleNames(manager.token)).toEqual(["A", "B"]);
    });

    it("removing a user from a group removes the access that came only from that group", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const user = await loginAs(ctx, "USER");
      const report = await addReport("Pipeline");
      const group = await addGroup("Comercial");
      await ctx.db.insert(reportGroupPermissions).values({ reportId: report.id, groupId: group.id });

      expect(await visibleNames(user.token)).toEqual([]);
      await http().put(`/groups/${group.id}/members/${user.userId}`).set(auth(manager.token)).expect(200);
      expect(await visibleNames(user.token)).toEqual(["Pipeline"]);
      await http().delete(`/groups/${group.id}/members/${user.userId}`).set(auth(manager.token)).expect(204);
      expect(await visibleNames(user.token)).toEqual([]);
    });

    it("canView answers false for unknown report ids and true for granted ones", async () => {
      const user = await loginAs(ctx, "USER");
      const report = await addReport("A");
      await ctx.db.insert(reportUserPermissions).values({ reportId: report.id, userId: user.userId });
      const permissions = ctx.app.get(PermissionsService);
      const asUser = { id: user.userId, role: "USER" as const };

      expect(await permissions.canView(asUser, report.id)).toBe(true);
      expect(await permissions.canView(asUser, MISSING)).toBe(false);
    });
  });

  describe("management", () => {
    it("MANAGER creates and updates a report, including deactivating it, and both are audited", async () => {
      const manager = await loginAs(ctx, "MANAGER");

      const created = await http()
        .post("/reports")
        .set(auth(manager.token))
        .send({ name: "Fluxo de caixa", description: "Mensal" })
        .expect(201);
      expect(created.body).toMatchObject({ name: "Fluxo de caixa", description: "Mensal", isActive: true });

      const updated = await http()
        .patch(`/reports/${created.body.id}`)
        .set(auth(manager.token))
        .send({ isActive: false })
        .expect(200);
      expect(updated.body.isActive).toBe(false);

      const log = (await http().get("/audit").set(auth(manager.token)).expect(200)).body;
      expect(log.map((e: { action: string }) => e.action)).toEqual(expect.arrayContaining(["report.created", "report.updated"]));
    });

    it("USER cannot create, update or manage permissions (403)", async () => {
      const user = await loginAs(ctx, "USER");
      const report = await addReport("A");
      const group = await addGroup("G");

      await http().post("/reports").set(auth(user.token)).send({ name: "X" }).expect(403);
      await http().patch(`/reports/${report.id}`).set(auth(user.token)).send({ name: "Y" }).expect(403);
      await http().get(`/reports/${report.id}/permissions`).set(auth(user.token)).expect(403);
      await http().put(`/reports/${report.id}/permissions/groups/${group.id}`).set(auth(user.token)).expect(403);
    });

    it("permission entries name the report, the group and the person", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const person = await createUser(ctx.db, { email: "pessoa@example.com", name: "Dani Rocha" });
      const report = await addReport("Pipeline de vendas");
      const group = await addGroup("Comercial");
      const base = `/reports/${report.id}/permissions`;

      await http().put(`${base}/groups/${group.id}`).set(auth(manager.token)).expect(200);
      await http().put(`${base}/users/${person.id}`).set(auth(manager.token)).expect(200);

      const log: Array<{ action: string; names: Record<string, string> }> = (await http().get("/audit").set(auth(manager.token)).expect(200)).body;
      expect(log.find((e) => e.action === "permission.group_granted")!.names).toEqual({ target: "Pipeline de vendas", group: "Comercial" });
      expect(log.find((e) => e.action === "permission.user_granted")!.names).toEqual({ target: "Pipeline de vendas", user: "Dani Rocha" });
    });

    it("grant and revoke write audit entries, and repeating a grant writes only one", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const user = await loginAs(ctx, "USER");
      const report = await addReport("A");
      const group = await addGroup("G");
      const base = `/reports/${report.id}/permissions`;

      await http().put(`${base}/groups/${group.id}`).set(auth(manager.token)).expect(200);
      await http().put(`${base}/groups/${group.id}`).set(auth(manager.token)).expect(200);
      await http().put(`${base}/users/${user.userId}`).set(auth(manager.token)).expect(200);
      await http().delete(`${base}/groups/${group.id}`).set(auth(manager.token)).expect(204);
      await http().delete(`${base}/users/${user.userId}`).set(auth(manager.token)).expect(204);

      const log: Array<{ action: string; actorId: string; targetType: string; targetId: string; metadata: Record<string, string> }> = (
        await http().get("/audit").set(auth(manager.token)).expect(200)
      ).body.filter((e: { action: string }) => e.action.startsWith("permission."));

      expect(log.map((e) => e.action).sort()).toEqual([
        "permission.group_granted",
        "permission.group_revoked",
        "permission.user_granted",
        "permission.user_revoked",
      ]);
      const groupGranted = log.find((e) => e.action === "permission.group_granted")!;
      expect(groupGranted).toMatchObject({
        actorId: manager.userId,
        targetType: "report",
        targetId: report.id,
        metadata: { groupId: group.id },
      });
    });

    it("GET /reports/:id/permissions lists the groups and users with access", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const user = await loginAs(ctx, "USER");
      const report = await addReport("A");
      const group = await addGroup("Comercial");
      await ctx.db.insert(reportGroupPermissions).values({ reportId: report.id, groupId: group.id });
      await ctx.db.insert(reportUserPermissions).values({ reportId: report.id, userId: user.userId });

      const res = await http().get(`/reports/${report.id}/permissions`).set(auth(manager.token)).expect(200);

      expect(res.body.groups.map((g: { name: string }) => g.name)).toEqual(["Comercial"]);
      expect(res.body.users.map((u: { id: string }) => u.id)).toEqual([user.userId]);
    });

    it("granting on an unknown report, group or user returns 404", async () => {
      const manager = await loginAs(ctx, "MANAGER");
      const report = await addReport("A");

      await http().put(`/reports/${MISSING}/permissions/groups/${MISSING}`).set(auth(manager.token)).expect(404);
      await http().put(`/reports/${report.id}/permissions/groups/${MISSING}`).set(auth(manager.token)).expect(404);
      await http().put(`/reports/${report.id}/permissions/users/${MISSING}`).set(auth(manager.token)).expect(404);
    });

    it("rejects a malformed report body with 400", async () => {
      const manager = await loginAs(ctx, "MANAGER");

      await http().post("/reports").set(auth(manager.token)).send({ name: "" }).expect(400);
    });
  });
});
