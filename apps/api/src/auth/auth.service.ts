import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Inject, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Cron, CronExpression } from "@nestjs/schedule";
import { and, eq, isNull, lt, sql } from "drizzle-orm";
import { Role } from "@lumen/shared";
import { DB, Db } from "../db/db.module";
import { refreshTokens, users } from "../db/schema";
import { DEMO_ACCOUNTS } from "../db/seed";
import { hashPassword, verifyPassword } from "./password";

export type TokenPair = { accessToken: string; refreshToken: string };
export type AuthUser = { id: string; role: Role };

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const refreshTtlMs = () => Number(process.env.REFRESH_TOKEN_TTL_DAYS ?? 14) * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  /** Verified against when the email is unknown, so both failures cost about the same. */
  private readonly dummyHash = hashPassword("dummy-password-for-timing");

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, password: string): Promise<TokenPair> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${email.toLowerCase()}`)
      .limit(1);

    const valid = user
      ? await verifyPassword(user.passwordHash, password)
      : (await verifyPassword(await this.dummyHash, password), false);
    if (!user || !valid) throw new UnauthorizedException("Invalid credentials");

    return this.issueTokens(user.id, user.role, randomUUID());
  }

  /** Passwordless session for the seeded demo account of a role. Callers must gate on DEMO_MODE. */
  async demoLogin(role: Role): Promise<TokenPair> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${DEMO_ACCOUNTS[role].email}`)
      .limit(1);
    if (!user) throw new NotFoundException();
    return this.issueTokens(user.id, user.role, randomUUID());
  }

  async refresh(rawToken: string): Promise<TokenPair> {
    const [row] = await this.db.select().from(refreshTokens).where(eq(refreshTokens.tokenHash, sha256(rawToken))).limit(1);
    if (!row) throw new UnauthorizedException("Invalid refresh token");

    if (row.revokedAt) {
      await this.revokeFamily(row.familyId); // replay of a rotated token: kill the whole session
      throw new UnauthorizedException("Invalid refresh token");
    }
    if (row.expiresAt.getTime() <= Date.now()) throw new UnauthorizedException("Invalid refresh token");

    // Atomic claim: only one caller can rotate this token.
    const claimed = await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.id, row.id), isNull(refreshTokens.revokedAt)))
      .returning({ id: refreshTokens.id });
    if (claimed.length === 0) {
      await this.revokeFamily(row.familyId);
      throw new UnauthorizedException("Invalid refresh token");
    }

    const [user] = await this.db.select().from(users).where(eq(users.id, row.userId)).limit(1);
    if (!user) throw new UnauthorizedException("Invalid refresh token");
    return this.issueTokens(user.id, user.role, row.familyId);
  }

  async logout(rawToken: string): Promise<void> {
    const [row] = await this.db.select().from(refreshTokens).where(eq(refreshTokens.tokenHash, sha256(rawToken))).limit(1);
    if (row) await this.revokeFamily(row.familyId);
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanupExpiredTokens(): Promise<number> {
    const removed = await this.db
      .delete(refreshTokens)
      .where(lt(refreshTokens.expiresAt, new Date()))
      .returning({ id: refreshTokens.id });
    return removed.length;
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)));
  }

  private async issueTokens(userId: string, role: Role, familyId: string): Promise<TokenPair> {
    const accessToken = await this.jwt.signAsync({ sub: userId, role });
    const refreshToken = randomBytes(32).toString("base64url");
    await this.db.insert(refreshTokens).values({
      userId,
      familyId,
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + refreshTtlMs()),
    });
    return { accessToken, refreshToken };
  }
}
