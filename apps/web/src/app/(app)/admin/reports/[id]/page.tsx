import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { grantPermission, revokePermission, setReportActive, updateReport } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { PageHeader, Panel, mutedClass } from "@/components/admin/ui";
import { Button } from "@/components/motion/button/base";
import { Input } from "@/components/motion/input";
import { FormSelect } from "@/components/ui/form-select";
import { ApiError, apiFetch } from "@/lib/api";
import { requireRole } from "@/lib/guard";
import type { AdminUser, Group, ReportPermissions, ReportSummary } from "@/lib/types";

type Target = "group" | "user";

function Grants({ reportId, targetType, granted, options, label, empty }: {
  reportId: string;
  targetType: Target;
  granted: Array<{ id: string; name: string; detail?: string }>;
  options: Array<{ value: string; label: string }>;
  label: string;
  empty: string;
}) {
  return (
    <>
      {granted.length === 0 ? (
        <p className={mutedClass}>{empty}</p>
      ) : (
        <ul className="divide-y divide-border/60">
          {granted.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-3">
              <span>
                {item.name} {item.detail && <span className="text-sm text-muted-foreground">{item.detail}</span>}
              </span>
              <ActionForm action={revokePermission} resetOnSuccess={false}>
                <input type="hidden" name="reportId" value={reportId} />
                <input type="hidden" name="targetType" value={targetType} />
                <input type="hidden" name="targetId" value={item.id} />
                <Button type="submit" variant="outline" size="sm">
                  Remover
                </Button>
              </ActionForm>
            </li>
          ))}
        </ul>
      )}
      {options.length > 0 && (
        <ActionForm action={grantPermission} className="mt-5 flex flex-wrap items-end gap-3 border-t border-border pt-5">
          <input type="hidden" name="reportId" value={reportId} />
          <input type="hidden" name="targetType" value={targetType} />
          <FormSelect label={label} name="targetId" options={options} className="w-72" />
          <Button type="submit" size="md">
            Liberar
          </Button>
        </ActionForm>
      )}
    </>
  );
}

export default async function ReportAccessPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN", "MANAGER");
  const { id } = await params;

  let report: ReportSummary, permissions: ReportPermissions, groups: Group[], users: AdminUser[];
  try {
    [report, permissions, groups, users] = await Promise.all([
      apiFetch<ReportSummary>(`/reports/${id}`),
      apiFetch<ReportPermissions>(`/reports/${id}/permissions`),
      apiFetch<Group[]>("/groups"),
      apiFetch<AdminUser[]>("/users"),
    ]);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  const grantedGroups = new Set(permissions.groups.map((group) => group.id));
  const grantedUsers = new Set(permissions.users.map((user) => user.id));
  // Admins and managers see every report already, so an individual grant only makes sense for a USER.
  const userOptions = users.filter((user) => user.role === "USER" && !grantedUsers.has(user.id)).map((user) => ({ value: user.id, label: user.name }));
  const groupOptions = groups.filter((group) => !grantedGroups.has(group.id)).map((group) => ({ value: group.id, label: group.name }));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/admin/reports" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft aria-hidden className="size-4" />
          Gerenciar relatórios
        </Link>
        <PageHeader
          title={report.name}
          description="Gestores e administradores veem todos os relatórios. Um usuário vê o relatório se ele ou algum grupo dele tiver acesso (a soma dos dois)."
        />
      </div>

      <Panel title="Dados do relatório">
        <ActionForm action={updateReport} resetOnSuccess={false} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={report.id} />
          <Input label="Nome" name="name" defaultValue={report.name} required />
          <Input label="Descrição" name="description" defaultValue={report.description ?? ""} />
          <div className="sm:col-span-2">
            <Button type="submit" size="md">
              Salvar dados
            </Button>
          </div>
        </ActionForm>
        <ActionForm action={setReportActive} resetOnSuccess={false} className="mt-6 flex flex-wrap items-center gap-4 border-t border-border pt-6">
          <input type="hidden" name="id" value={report.id} />
          <input type="hidden" name="isActive" value={String(!report.isActive)} />
          <Button type="submit" variant="outline" size="md">
            {report.isActive ? "Desativar relatório" : "Ativar relatório"}
          </Button>
          <p className={mutedClass}>{report.isActive ? "Ativo: aparece para quem tem acesso." : "Desativado: ninguém vê, nem quem tem acesso."}</p>
        </ActionForm>
      </Panel>

      <Panel title="Grupos com acesso">
        <Grants
          reportId={report.id}
          targetType="group"
          granted={permissions.groups}
          options={groupOptions}
          label="Liberar para um grupo"
          empty="Nenhum grupo tem acesso a este relatório."
        />
      </Panel>

      <Panel title="Usuários com acesso individual">
        <Grants
          reportId={report.id}
          targetType="user"
          granted={permissions.users.map((user) => ({ id: user.id, name: user.name, detail: user.email }))}
          options={userOptions}
          label="Liberar para um usuário"
          empty="Nenhum usuário tem acesso individual a este relatório."
        />
      </Panel>
    </div>
  );
}
