import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { SchedulerRegistry } from "@nestjs/schedule";
import { sql } from "drizzle-orm";
import { DB, Db } from "../db/db.module";
import { seedDemoData } from "../db/seed";
import { users } from "../db/schema";
import { ALL_TABLES } from "../db/tables";

const INTERVAL_NAME = "demo-reset";

/** Puts the public demo back to its seeded state. Destructive: it refuses to run unless DEMO_MODE=true. */
@Injectable()
export class DemoResetService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DemoResetService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly registry: SchedulerRegistry,
  ) {}

  async onModuleInit(): Promise<void> {
    if (process.env.DEMO_MODE !== "true") return;
    // A free host sleeps long before the first periodic reset would fire, so a brand-new database must be seeded now.
    await this.seedIfEmpty().catch((error) => this.logger.error("demo seed failed", error instanceof Error ? error.stack : String(error)));
    const hours = Number(process.env.DEMO_RESET_INTERVAL_HOURS ?? 6);
    if (!(hours > 0)) return;

    const handle = setInterval(() => {
      this.reset().catch((error) => this.logger.error("demo reset failed", error instanceof Error ? error.stack : String(error)));
    }, hours * 60 * 60 * 1000);
    handle.unref();
    this.registry.addInterval(INTERVAL_NAME, handle);
  }

  onModuleDestroy(): void {
    if (this.registry.doesExist("interval", INTERVAL_NAME)) this.registry.deleteInterval(INTERVAL_NAME);
  }

  /** Seeds the demo data when DEMO_MODE=true and there are no users at all; never touches a database that has users. */
  async seedIfEmpty(): Promise<boolean> {
    if (process.env.DEMO_MODE !== "true") return false;
    const [anyone] = await this.db.select({ id: users.id }).from(users).limit(1);
    if (anyone) return false;
    await seedDemoData(this.db);
    this.logger.log("empty database: demo data seeded");
    return true;
  }

  async reset(): Promise<void> {
    if (process.env.DEMO_MODE !== "true") throw new Error("Demo reset is only available when DEMO_MODE=true");

    await this.db.transaction(async (tx) => {
      await tx.execute(sql.raw(`TRUNCATE ${ALL_TABLES.join(", ")} RESTART IDENTITY CASCADE`));
      await seedDemoData(tx);
    });
  }
}
