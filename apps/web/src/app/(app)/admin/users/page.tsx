import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/ui";
import { UsersManager, type UserRow } from "@/components/admin/users-manager";
import { apiFetch } from "@/lib/api";
import { requireRole } from "@/lib/guard";
import type { AdminUser, Group, ReportPermissions, ReportSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Usuários" };

const ROLE_OPTIONS = [
  { value: "USER", label: "Usuário" },
  { value: "MANAGER", label: "Gestor" },
  { value: "ADMIN", label: "Administrador" },
];

export default async function UsersPage() {
  await requireRole("ADMIN");
  const [users, groups, reports] = await Promise.all([apiFetch<AdminUser[]>("/users"), apiFetch<Group[]>("/groups"), apiFetch<ReportSummary[]>("/reports")]);
  const permissions = await Promise.all(reports.map((report) => apiFetch<ReportPermissions>(`/reports/${report.id}/permissions`)));

  const rows: UserRow[] = users.map((user) => {
    const memberOf = groups.filter((group) => group.members.some((member) => member.id === user.id));
    const seesAll = user.role !== "USER";
    // For a USER the access is the union of group grants and individual grants; record where each one comes from.
    const access = seesAll
      ? []
      : reports.flatMap((report, index) => {
          const via = [
            ...memberOf.filter((group) => permissions[index].groups.some((granted) => granted.id === group.id)).map((group) => group.name),
            ...(permissions[index].users.some((granted) => granted.id === user.id) ? ["individual"] : []),
          ];
          return via.length > 0 ? [{ id: report.id, name: report.name, via }] : [];
        });
    return { id: user.id, name: user.name, email: user.email, role: user.role, groups: memberOf.map((group) => ({ id: group.id, name: group.name })), seesAll, access };
  });

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Usuários" description="Só administradores gerenciam contas e grupos. O último administrador não pode ser removido nem rebaixado." />
      <UsersManager users={rows} allGroups={groups.map((group) => ({ id: group.id, name: group.name, members: group.members.length }))} allReports={reports.map((report) => ({ id: report.id, name: report.name }))} roleOptions={ROLE_OPTIONS} totalReports={reports.length} />
    </div>
  );
}
