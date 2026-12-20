import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { ReportsManager, type ReportRow } from "@/components/admin/reports-manager";
import { apiFetch } from "@/lib/api";
import { brasiliaHour } from "@/lib/format";
import { requireRole } from "@/lib/guard";
import type { Group, RefreshState, ReportPermissions, ReportSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Gerenciar relatórios" };

const describe = (schedule: NonNullable<RefreshState["schedule"]>) =>
  `${schedule.frequency === "daily" ? "Diária" : "Semanal"} às ${String(schedule.hour).padStart(2, "0")}:00 UTC (${brasiliaHour(schedule.hour)}:00 em Brasília)`;

export default async function AdminReportsPage() {
  await requireRole("ADMIN", "MANAGER");
  const [reports, groups] = await Promise.all([apiFetch<ReportSummary[]>("/reports"), apiFetch<Group[]>("/groups")]);
  const details = await Promise.all(
    reports.map(async (report) => {
      const [permissions, refresh] = await Promise.all([apiFetch<ReportPermissions>(`/reports/${report.id}/permissions`), apiFetch<RefreshState>(`/reports/${report.id}/refresh`)]);
      return { permissions, refresh };
    }),
  );

  const rows: ReportRow[] = reports.map((report, index) => ({
    id: report.id,
    name: report.name,
    description: report.description,
    isActive: report.isActive,
    groups: details[index].permissions.groups,
    people: details[index].permissions.users.length,
    schedule: details[index].refresh.schedule ? describe(details[index].refresh.schedule!) : null,
  }));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Gerenciar relatórios" description="Veja quem acessa cada relatório, ative ou desative, e libere por grupo direto na matriz." />
      <ReportsManager rows={rows} groups={groups.map((group) => ({ id: group.id, name: group.name }))} />
    </div>
  );
}
