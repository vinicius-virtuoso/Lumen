import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { SchedulerRegistry } from "@nestjs/schedule";
import { sql } from "drizzle-orm";
import { DB, Db } from "../db/db.module";
import { seedDemoData } from "../db/seed";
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

  onModuleInit(): void {
    if (process.env.DEMO_MODE !== "true") return;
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

  async reset(): Promise<void> {
    if (process.env.DEMO_MODE !== "true") throw new Error("Demo reset is only available when DEMO_MODE=true");

    await this.db.transaction(async (tx) => {
      await tx.execute(sql.raw(`TRUNCATE ${ALL_TABLES.join(", ")} RESTART IDENTITY CASCADE`));
      await seedDemoData(tx);
    });
  }
}
