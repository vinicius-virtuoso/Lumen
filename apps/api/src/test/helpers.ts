import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { sql } from "drizzle-orm";
import { Role } from "@lumen/shared";
import { AppModule } from "../app.module";
import { hashPassword } from "../auth/password";
import { DB, Db } from "../db/db.module";
import { runMigrations } from "../db/migrate";
import { users } from "../db/schema";
import { configureApp } from "../configure-app";

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://lumen:lumen@localhost:5544/lumen_test";

export type TestContext = {
  app: INestApplication;
  db: Db;
  reset(): Promise<void>;
  close(): Promise<void>;
};

const TABLES = [
  "audit_log",
  "refresh_runs",
  "refresh_schedules",
  "report_user_permissions",
  "report_group_permissions",
  "reports",
  "group_members",
  "groups",
  "refresh_tokens",
  "users",
];

export async function createTestApp(options: { env?: Record<string, string> } = {}): Promise<TestContext> {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.JWT_ACCESS_SECRET = "test-secret-test-secret-test-secret-123456";
  process.env.THROTTLE_GLOBAL_LIMIT = "1000";
  process.env.THROTTLE_AUTH_LIMIT = "1000";
  Object.assign(process.env, options.env ?? {});
  await runMigrations(TEST_DATABASE_URL);

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  const db = app.get<Db>(DB);

  return {
    app,
    db,
    reset: async () => {
      await db.execute(sql.raw(`TRUNCATE ${TABLES.join(", ")} RESTART IDENTITY CASCADE`));
    },
    close: async () => {
      await app.close();
    },
  };
}

export async function createUser(
  db: Db,
  input: { email: string; password?: string; role?: Role; name?: string },
) {
  const [user] = await db
    .insert(users)
    .values({
      name: input.name ?? "Test User",
      email: input.email,
      passwordHash: await hashPassword(input.password ?? "correct-horse-battery"),
      role: input.role ?? "USER",
    })
    .returning();
  return user;
}
