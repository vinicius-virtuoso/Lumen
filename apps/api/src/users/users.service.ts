import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, asc, eq, ne } from "drizzle-orm";
import { CreateUserInput, UpdateUserInput } from "@lumen/shared";
import { AuditService } from "../audit/audit.service";
import { AuthUser } from "../auth/auth.service";
import { hashPassword } from "../auth/password";
import { isUniqueViolation } from "../common/db-errors";
import { DB, Db } from "../db/db.module";
import { users } from "../db/schema";

const publicColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
  createdAt: users.createdAt,
};

@Injectable()
export class UsersService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audit: AuditService,
  ) {}

  list() {
    return this.db.select(publicColumns).from(users).orderBy(asc(users.createdAt));
  }

  async create(actor: AuthUser, input: CreateUserInput) {
    try {
      const [created] = await this.db
        .insert(users)
        .values({ name: input.name, email: input.email, role: input.role, passwordHash: await hashPassword(input.password) })
        .returning(publicColumns);
      await this.audit.record({
        actorId: actor.id,
        action: "user.created",
        targetType: "user",
        targetId: created.id,
        metadata: { email: created.email, role: created.role },
      });
      return created;
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException("Email already in use");
      throw error;
    }
  }

  async update(actor: AuthUser, id: string, input: UpdateUserInput) {
    const existing = await this.find(id);
    if (Object.keys(input).length === 0) return existing; // drizzle refuses an empty SET
    if (input.role && existing.role === "ADMIN" && input.role !== "ADMIN") await this.assertAnotherAdmin(id);

    try {
      const [updated] = await this.db.update(users).set(input).where(eq(users.id, id)).returning(publicColumns);
      await this.audit.record({
        actorId: actor.id,
        action: "user.updated",
        targetType: "user",
        targetId: id,
        metadata: { changes: input, previousRole: existing.role },
      });
      return updated;
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException("Email already in use");
      throw error;
    }
  }

  async remove(actor: AuthUser, id: string): Promise<void> {
    const existing = await this.find(id);
    if (existing.role === "ADMIN") await this.assertAnotherAdmin(id);

    await this.db.delete(users).where(eq(users.id, id));
    await this.audit.record({
      actorId: actor.id,
      action: "user.deleted",
      targetType: "user",
      targetId: id,
      metadata: { email: existing.email },
      names: { target: existing.name },
    });
  }

  private async find(id: string) {
    const [user] = await this.db.select(publicColumns).from(users).where(eq(users.id, id));
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  private async assertAnotherAdmin(excludingId: string): Promise<void> {
    const others = await this.db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.role, "ADMIN"), ne(users.id, excludingId)))
      .limit(1);
    if (others.length === 0) throw new ConflictException("Cannot remove or demote the last administrator");
  }
}
