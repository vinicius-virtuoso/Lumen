import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { sql } from "drizzle-orm";
import { AppModule } from "../app.module";
import { DB, Db } from "../db/db.module";
import { runMigrations } from "../db/migrate";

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

export async function createTestApp(): Promise<TestContext> {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.JWT_ACCESS_SECRET ??= "test-secret-test-secret-test-secret-123456";
  await runMigrations(TEST_DATABASE_URL);

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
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
