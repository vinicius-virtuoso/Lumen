import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, asc, eq, SQL, sql } from "drizzle-orm";
import { AuditService } from "../audit/audit.service";
import { AuthUser } from "../auth/auth.service";
import { DB, Db } from "../db/db.module";
import { groupMembers, groups, reportGroupPermissions, reportUserPermissions, reports, users } from "../db/schema";

export type ReportSummary = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
};

export const reportSummaryColumns = {
  id: reports.id,
  name: reports.name,
  description: reports.description,
  isActive: reports.isActive,
};

/**
 * The only place that decides who may see a report.
 * ADMIN and MANAGER see every report (they manage them). A USER sees an active report when they were
 * granted it individually or through any group they belong to (the union of both).
 */
@Injectable()
export class PermissionsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
  ) {}

  async canView(user: AuthUser, reportId: string): Promise<boolean> {
    const condition = this.canSee(user);
    const rows = await this.db
      .select({ id: reports.id })
      .from(reports)
      .where(condition ? and(eq(reports.id, reportId), condition) : eq(reports.id, reportId))
      .limit(1);
    return rows.length > 0;
  }

  listVisibleReports(user: AuthUser): Promise<ReportSummary[]> {
    return this.db.select(reportSummaryColumns).from(reports).where(this.canSee(user)).orderBy(asc(reports.name));
  }

  async listPermissions(reportId: string) {
    await this.assertReport(reportId);
    const [groupRows, userRows] = await Promise.all([
      this.db
        .select({ id: groups.id, name: groups.name })
        .from(reportGroupPermissions)
        .innerJoin(groups, eq(groups.id, reportGroupPermissions.groupId))
        .where(eq(reportGroupPermissions.reportId, reportId))
        .orderBy(asc(groups.name)),
      this.db
        .select({ id: users.id, name: users.name, email: users.email })
        .from(reportUserPermissions)
        .innerJoin(users, eq(users.id, reportUserPermissions.userId))
        .where(eq(reportUserPermissions.reportId, reportId))
        .orderBy(asc(users.name)),
    ]);
    return { groups: groupRows, users: userRows };
  }

  async grantToGroup(actor: AuthUser, reportId: string, groupId: string): Promise<void> {
    await this.assertReport(reportId);
    const [group] = await this.db.select({ id: groups.id }).from(groups).where(eq(groups.id, groupId));
    if (!group) throw new NotFoundException("Group not found");

    const inserted = await this.db
      .insert(reportGroupPermissions)
      .values({ reportId, groupId, grantedBy: actor.id })
      .onConflictDoNothing()
      .returning({ groupId: reportGroupPermissions.groupId });
    if (inserted.length > 0) await this.record(actor, "permission.group_granted", reportId, { groupId });
  }

  async revokeFromGroup(actor: AuthUser, reportId: string, groupId: string): Promise<void> {
    await this.assertReport(reportId);
    const removed = await this.db
      .delete(reportGroupPermissions)
      .where(and(eq(reportGroupPermissions.reportId, reportId), eq(reportGroupPermissions.groupId, groupId)))
      .returning({ groupId: reportGroupPermissions.groupId });
    if (removed.length > 0) await this.record(actor, "permission.group_revoked", reportId, { groupId });
  }

  async grantToUser(actor: AuthUser, reportId: string, userId: string): Promise<void> {
    await this.assertReport(reportId);
    const [user] = await this.db.select({ id: users.id }).from(users).where(eq(users.id, userId));
    if (!user) throw new NotFoundException("User not found");

    const inserted = await this.db
      .insert(reportUserPermissions)
      .values({ reportId, userId, grantedBy: actor.id })
      .onConflictDoNothing()
      .returning({ userId: reportUserPermissions.userId });
    if (inserted.length > 0) await this.record(actor, "permission.user_granted", reportId, { userId });
  }

  async revokeFromUser(actor: AuthUser, reportId: string, userId: string): Promise<void> {
    await this.assertReport(reportId);
    const removed = await this.db
      .delete(reportUserPermissions)
      .where(and(eq(reportUserPermissions.reportId, reportId), eq(reportUserPermissions.userId, userId)))
      .returning({ userId: reportUserPermissions.userId });
    if (removed.length > 0) await this.record(actor, "permission.user_revoked", reportId, { userId });
  }

  /** `undefined` means "no restriction" (staff); otherwise a condition on the `reports` table. */
  private canSee(user: AuthUser): SQL | undefined {
    if (user.role !== "USER") return undefined;
    return sql`(${reports.isActive} AND (
      EXISTS (
        SELECT 1 FROM ${reportUserPermissions}
        WHERE ${reportUserPermissions.reportId} = ${reports.id} AND ${reportUserPermissions.userId} = ${user.id}
      ) OR EXISTS (
        SELECT 1 FROM ${reportGroupPermissions}
        INNER JOIN ${groupMembers} ON ${groupMembers.groupId} = ${reportGroupPermissions.groupId}
        WHERE ${reportGroupPermissions.reportId} = ${reports.id} AND ${groupMembers.userId} = ${user.id}
      )
    ))`;
  }

  private async assertReport(reportId: string): Promise<void> {
    const [report] = await this.db.select({ id: reports.id }).from(reports).where(eq(reports.id, reportId));
    if (!report) throw new NotFoundException("Report not found");
  }

  private record(actor: AuthUser, action: string, reportId: string, metadata: Record<string, unknown>) {
    return this.audit.record({ actorId: actor.id, action, targetType: "report", targetId: reportId, metadata });
  }
}
