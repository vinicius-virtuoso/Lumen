import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { desc, eq, lt } from "drizzle-orm";
import { ScheduleInput } from "@lumen/shared";
import { AuthUser } from "../auth/auth.service";
import { DB, Db } from "../db/db.module";
import { refreshRuns, refreshSchedules, reports } from "../db/schema";
import { REPORT_PROVIDER, RefreshResult, ReportProvider, ReportRecord } from "../providers/report-provider";
import { firstRunAt } from "./schedule";

export type RefreshRunRecord = typeof refreshRuns.$inferSelect;
export type RefreshScheduleRecord = typeof refreshSchedules.$inferSelect;

@Injectable()
export class RefreshService {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(REPORT_PROVIDER) private readonly provider: ReportProvider,
  ) {}

  async getState(reportId: string, runLimit = 50) {
    await this.findReport(reportId);
    const [schedule] = await this.db.select().from(refreshSchedules).where(eq(refreshSchedules.reportId, reportId));
    const runs = await this.db
      .select()
      .from(refreshRuns)
      .where(eq(refreshRuns.reportId, reportId))
      .orderBy(desc(refreshRuns.startedAt))
      .limit(runLimit);
    return { schedule: schedule ?? null, runs };
  }

  async setSchedule(reportId: string, input: ScheduleInput): Promise<RefreshScheduleRecord> {
    await this.findReport(reportId);
    const values = { frequency: input.frequency, hour: input.hour, minute: input.minute, interval: input.interval, weekday: input.weekday ?? null, nextRunAt: firstRunAt(new Date(), input), updatedAt: new Date() };
    const [schedule] = await this.db
      .insert(refreshSchedules)
      .values({ reportId, ...values })
      .onConflictDoUpdate({ target: refreshSchedules.reportId, set: values })
      .returning();
    return schedule;
  }

  /** Deletes run history older than `days` days and returns how many rows went away. */
  async purgeOldRuns(now: Date, days: number): Promise<number> {
    const removed = await this.db
      .delete(refreshRuns)
      .where(lt(refreshRuns.startedAt, new Date(now.getTime() - days * 24 * 60 * 60 * 1000)))
      .returning({ id: refreshRuns.id });
    return removed.length;
  }

  async clearSchedule(reportId: string): Promise<void> {
    await this.findReport(reportId);
    await this.db.delete(refreshSchedules).where(eq(refreshSchedules.reportId, reportId));
  }

  async runNow(actor: AuthUser, reportId: string): Promise<RefreshRunRecord> {
    const report = await this.findReport(reportId);
    return this.executeRun(report, "manual", actor.id);
  }

  /** Calls the provider, stores the outcome (even when the provider throws) and bumps lastRefreshedAt on success. */
  async executeRun(report: ReportRecord, trigger: "manual" | "scheduled", triggeredBy: string | null): Promise<RefreshRunRecord> {
    const startedAt = new Date();
    let result: RefreshResult;
    try {
      result = await this.provider.refresh(report);
    } catch (error) {
      result = {
        status: "failed",
        simulated: this.provider.id === "demo",
        message: error instanceof Error ? error.message : String(error),
        finishedAt: new Date(),
      };
    }

    const [run] = await this.db
      .insert(refreshRuns)
      .values({
        reportId: report.id,
        startedAt,
        finishedAt: result.finishedAt,
        status: result.status,
        simulated: result.simulated,
        message: result.message ?? null,
        trigger,
        triggeredBy,
      })
      .returning();
    if (result.status === "succeeded") {
      await this.db.update(reports).set({ lastRefreshedAt: result.finishedAt }).where(eq(reports.id, report.id));
    }
    return run;
  }

  private async findReport(id: string): Promise<ReportRecord> {
    const [report] = await this.db.select().from(reports).where(eq(reports.id, id));
    if (!report) throw new NotFoundException("Report not found");
    return report;
  }
}
