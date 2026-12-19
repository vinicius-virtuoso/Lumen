import { Controller, Get, Inject } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { sql } from "drizzle-orm";
import { DB, Db } from "../db/db.module";

/** For platform health checks: 200 only while the database answers. No data is exposed. */
@Controller("health")
@SkipThrottle()
export class HealthController {
  constructor(@Inject(DB) private readonly db: Db) {}

  @Get()
  async check() {
    await this.db.execute(sql`select 1`);
    return { status: "ok" };
  }
}
