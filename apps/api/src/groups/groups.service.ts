import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, asc, eq } from "drizzle-orm";
import { CreateGroupInput } from "@lumen/shared";
import { AuditService } from "../audit/audit.service";
import { AuthUser } from "../auth/auth.service";
import { isUniqueViolation } from "../common/db-errors";
import { DB, Db } from "../db/db.module";
import { groupMembers, groups, users } from "../db/schema";

@Injectable()
export class GroupsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
  ) {}

  async list() {
    const rows = await this.db.select().from(groups).orderBy(asc(groups.name));
    const members = await this.db
      .select({ groupId: groupMembers.groupId, id: users.id, name: users.name, email: users.email })
      .from(groupMembers)
      .innerJoin(users, eq(users.id, groupMembers.userId))
      .orderBy(asc(users.name));

    return rows.map((group) => ({
      ...group,
      members: members.filter((m) => m.groupId === group.id).map(({ id, name, email }) => ({ id, name, email })),
    }));
  }

  async create(actor: AuthUser, input: CreateGroupInput) {
    try {
      const [group] = await this.db.insert(groups).values({ name: input.name }).returning();
      await this.audit.record({
        actorId: actor.id,
        action: "group.created",
        targetType: "group",
        targetId: group.id,
        metadata: { name: group.name },
      });
      return group;
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException("Group name already in use");
      throw error;
    }
  }

  async rename(actor: AuthUser, id: string, input: CreateGroupInput) {
    const existing = await this.find(id);
    try {
      const [group] = await this.db.update(groups).set({ name: input.name }).where(eq(groups.id, id)).returning();
      await this.audit.record({
        actorId: actor.id,
        action: "group.renamed",
        targetType: "group",
        targetId: id,
        metadata: { name: group.name, previousName: existing.name },
      });
      return group;
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException("Group name already in use");
      throw error;
    }
  }

  async remove(actor: AuthUser, id: string): Promise<void> {
    const existing = await this.find(id);
    await this.db.delete(groups).where(eq(groups.id, id));
    await this.audit.record({
      actorId: actor.id,
      action: "group.deleted",
      targetType: "group",
      targetId: id,
      metadata: { name: existing.name },
      names: { target: existing.name },
    });
  }

  async addMember(actor: AuthUser, groupId: string, userId: string): Promise<void> {
    await this.find(groupId);
    await this.assertUserExists(userId);

    const inserted = await this.db
      .insert(groupMembers)
      .values({ groupId, userId })
      .onConflictDoNothing()
      .returning({ userId: groupMembers.userId });
    if (inserted.length > 0) {
      await this.audit.record({
        actorId: actor.id,
        action: "group.member_added",
        targetType: "group",
        targetId: groupId,
        metadata: { userId },
      });
    }
  }

  async removeMember(actor: AuthUser, groupId: string, userId: string): Promise<void> {
    await this.find(groupId);
    const removed = await this.db
      .delete(groupMembers)
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)))
      .returning({ userId: groupMembers.userId });
    if (removed.length > 0) {
      await this.audit.record({
        actorId: actor.id,
        action: "group.member_removed",
        targetType: "group",
        targetId: groupId,
        metadata: { userId },
      });
    }
  }

  private async find(id: string) {
    const [group] = await this.db.select().from(groups).where(eq(groups.id, id));
    if (!group) throw new NotFoundException("Group not found");
    return group;
  }

  private async assertUserExists(id: string): Promise<void> {
    const [user] = await this.db.select({ id: users.id }).from(users).where(eq(users.id, id));
    if (!user) throw new NotFoundException("User not found");
  }
}
