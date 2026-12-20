import { Inject, Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { and, eq, lte } from "drizzle-orm";
import { DB, Db } from "../db/db.module";
import { refreshSchedules, reports } from "../db/schema";
import { RefreshService } from "./refresh.service";
import { advance } from "./schedule";

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly refresh: RefreshService,
  ) {}

  /** Starts every due schedule of an active report and returns how many it started. Safe to call concurrently. */
  async tick(now: Date): Promise<number> {
    const due = await this.db
      .select({ schedule: refreshSchedules, report: reports })
      .from(refreshSchedules)
      .innerJoin(reports, eq(reports.id, refreshSchedules.reportId))
      .where(and(lte(refreshSchedules.nextRunAt, now), eq(reports.isActive, true)));

    let started = 0;
    for (const { schedule, report } of due) {
      // Claim the due slot by moving nextRunAt; only one concurrent tick can win this update.
      const claimed = await this.db
        .update(refreshSchedules)
        .set({ nextRunAt: advance(schedule.nextRunAt, schedule, now), updatedAt: new Date() })
        .where(and(eq(refreshSchedules.reportId, schedule.reportId), eq(refreshSchedules.nextRunAt, schedule.nextRunAt)))
        .returning({ reportId: refreshSchedules.reportId });
      if (claimed.length === 0) continue;

      await this.refresh.executeRun(report, "scheduled", null);
      started++;
    }
    return started;
  }

  /** Run history is kept for RUN_RETENTION_DAYS (default 30) days; the last refresh time of each report stays on the report. */
  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanupRuns(): Promise<void> {
    if (process.env.SCHEDULER_ENABLED === "false") return;
    const days = Number(process.env.RUN_RETENTION_DAYS ?? 30);
    try {
      await this.refresh.purgeOldRuns(new Date(), Number.isFinite(days) && days >= 1 ? days : 30);
    } catch (error) {
      this.logger.error("run history cleanup failed", error instanceof Error ? error.stack : String(error));
    }
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async onMinute(): Promise<void> {
    if (process.env.SCHEDULER_ENABLED === "false") return;
    try {
      await this.tick(new Date());
    } catch (error) {
      this.logger.error("scheduler tick failed", error instanceof Error ? error.stack : String(error));
    }
  }
}
