import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { CreateReportInput, UpdateReportInput } from "@lumen/shared";
import { AuditService } from "../audit/audit.service";
import { AuthUser } from "../auth/auth.service";
import { DB, Db } from "../db/db.module";
import { reports } from "../db/schema";
import { REPORT_PROVIDER, ReportProvider, ReportViewModel } from "../providers/report-provider";
import { PermissionsService, ReportSummary, reportSummaryColumns } from "./permissions.service";

@Injectable()
export class ReportsService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly permissions: PermissionsService,
    private readonly audit: AuditService,
    @Inject(REPORT_PROVIDER) private readonly provider: ReportProvider,
  ) {}

  list(user: AuthUser): Promise<ReportSummary[]> {
    return this.permissions.listVisibleReports(user);
  }

  /** Unknown id and "not allowed" are indistinguishable on purpose. */
  async get(user: AuthUser, id: string): Promise<ReportSummary> {
    if (!(await this.permissions.canView(user, id))) throw new NotFoundException("Report not found");
    const [report] = await this.db.select(reportSummaryColumns).from(reports).where(eq(reports.id, id));
    return report;
  }

  async view(user: AuthUser, id: string): Promise<ReportViewModel> {
    await this.get(user, id); // 404 unless the user may see it
    const [report] = await this.db.select().from(reports).where(eq(reports.id, id));
    return this.provider.getViewModel(report);
  }

  async create(actor: AuthUser, input: CreateReportInput): Promise<ReportSummary> {
    const [report] = await this.db
      .insert(reports)
      .values({ name: input.name, description: input.description ?? null, isActive: input.isActive ?? true })
      .returning(reportSummaryColumns);
    await this.audit.record({
      actorId: actor.id,
      action: "report.created",
      targetType: "report",
      targetId: report.id,
      metadata: { name: report.name },
    });
    return report;
  }

  async update(actor: AuthUser, id: string, input: UpdateReportInput): Promise<ReportSummary> {
    const [existing] = await this.db.select(reportSummaryColumns).from(reports).where(eq(reports.id, id));
    if (!existing) throw new NotFoundException("Report not found");
    if (Object.keys(input).length === 0) return existing;

    const [report] = await this.db.update(reports).set(input).where(eq(reports.id, id)).returning(reportSummaryColumns);
    await this.audit.record({
      actorId: actor.id,
      action: "report.updated",
      targetType: "report",
      targetId: id,
      metadata: { changes: input },
    });
    return report;
  }
}
