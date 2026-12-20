import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { ReportsManager, type ReportRow } from "@/components/admin/reports-manager";
import { apiFetch } from "@/lib/api";
import { brasiliaHour } from "@/lib/format";
import { requireRole } from "@/lib/guard";
import type { AdminUser, Group, RefreshSchedule, RefreshState, ReportPermissions, ReportSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Gerenciar relatórios" };

const describe = (schedule: RefreshSchedule) =>
  `${schedule.frequency === "daily" ? "Diária" : "Semanal"} às ${String(schedule.hour).padStart(2, "0")}:00 UTC (${brasiliaHour(schedule.hour)}:00 em Brasília)`;

export default async function AdminReportsPage() {
  await requireRole("ADMIN", "MANAGER");
  const [reports, groups, users] = await Promise.all([apiFetch<ReportSummary[]>("/reports"), apiFetch<Group[]>("/groups"), apiFetch<AdminUser[]>("/users")]);
  const details = await Promise.all(
    reports.map(async (report) => {
      const [permissions, refresh] = await Promise.all([apiFetch<ReportPermissions>(`/reports/${report.id}/permissions`), apiFetch<RefreshState>(`/reports/${report.id}/refresh`)]);
      return { permissions, refresh };
    }),
  );

  const rows: ReportRow[] = reports.map((report, index) => {
    const { permissions, refresh } = details[index];
    return {
      id: report.id,
      name: report.name,
      description: report.description,
      isActive: report.isActive,
      groups: permissions.groups,
      users: permissions.users.map((user) => ({ id: user.id, name: user.name, detail: user.email })),
      schedule: refresh.schedule,
      scheduleText: refresh.schedule ? describe(refresh.schedule) : null,
      runs: refresh.runs,
    };
  });

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Gerenciar relatórios" description="Veja quem acessa cada relatório e, pelo menu Ações de cada linha, atualize, agende e libere acesso sem sair da tabela." />
      <ReportsManager
        rows={rows}
        groups={groups.map((group) => ({ id: group.id, name: group.name }))}
        // Admins and managers see every report already, so an individual grant only makes sense for a USER.
        allUsers={users.filter((user) => user.role === "USER").map((user) => ({ id: user.id, name: user.name }))}
      />
    </div>
  );
}
