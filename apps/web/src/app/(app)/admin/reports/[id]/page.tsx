import Link from "next/link";
import { notFound } from "next/navigation";
import { grantPermission, revokePermission, setReportActive, updateReport } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { PageHeader, Panel, labelClass, mutedClass } from "@/components/admin/ui";
import { GlassButton, GlassInput, GlassSelect } from "@/components/glass";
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
            <li key={item.id} className="flex items-center justify-between gap-3 py-2">
              <span>
                {item.name} {item.detail && <span className="text-sm text-muted">{item.detail}</span>}
              </span>
              <ActionForm action={revokePermission} resetOnSuccess={false}>
                <input type="hidden" name="reportId" value={reportId} />
                <input type="hidden" name="targetType" value={targetType} />
                <input type="hidden" name="targetId" value={item.id} />
                <GlassButton type="submit" size="md">
                  Remover
                </GlassButton>
              </ActionForm>
            </li>
          ))}
        </ul>
      )}
      {options.length > 0 && (
        <ActionForm action={grantPermission} className="mt-4 flex flex-wrap items-end gap-3">
          <input type="hidden" name="reportId" value={reportId} />
          <input type="hidden" name="targetType" value={targetType} />
          <GlassSelect label={label} name="targetId" placeholder="Escolha" options={options} className="w-72" />
          <GlassButton type="submit" size="lg" material="tinted" className="bg-amber text-black">
            Liberar
          </GlassButton>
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
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <Link href="/admin/reports" className="text-sm text-muted hover:text-foreground">
        ← Gerenciar relatórios
      </Link>
      <PageHeader
        title={report.name}
        description="Gestores e administradores veem todos os relatórios. Um usuário vê o relatório se ele ou algum grupo dele tiver acesso (a soma dos dois)."
      />

      <Panel title="Dados do relatório">
        <ActionForm action={updateReport} resetOnSuccess={false} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={report.id} />
          <div>
            <label htmlFor="report-name" className={labelClass}>
              Nome
            </label>
            <GlassInput id="report-name" name="name" size="lg" defaultValue={report.name} required clearable={false} className="w-full" />
          </div>
          <div>
            <label htmlFor="report-description" className={labelClass}>
              Descrição
            </label>
            <GlassInput id="report-description" name="description" size="lg" defaultValue={report.description ?? ""} clearable={false} className="w-full" />
          </div>
          <div className="sm:col-span-2">
            <GlassButton type="submit" size="lg">
              Salvar dados
            </GlassButton>
          </div>
        </ActionForm>
        <ActionForm action={setReportActive} resetOnSuccess={false} className="mt-6 flex items-center gap-4 border-t border-border pt-6">
          <input type="hidden" name="id" value={report.id} />
          <input type="hidden" name="isActive" value={String(!report.isActive)} />
          <GlassButton type="submit" size="lg">
            {report.isActive ? "Desativar relatório" : "Ativar relatório"}
          </GlassButton>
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
