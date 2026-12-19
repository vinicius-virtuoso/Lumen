import type { Metadata } from "next";
import Link from "next/link";
import { createReport } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { PageHeader, Panel, labelClass, pillClass, tableClass, tdClass, thClass } from "@/components/admin/ui";
import { GlassButton, GlassInput } from "@/components/glass";
import { apiFetch } from "@/lib/api";
import { requireRole } from "@/lib/guard";
import type { ReportSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Gerenciar relatórios" };

export default async function AdminReportsPage() {
  await requireRole("ADMIN", "MANAGER");
  const reports = await apiFetch<ReportSummary[]>("/reports");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title="Gerenciar relatórios" description="Cadastre relatórios, ative ou desative e controle quem pode vê-los." />

      <Panel title="Novo relatório">
        <ActionForm action={createReport} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="new-report-name" className={labelClass}>
              Nome
            </label>
            <GlassInput id="new-report-name" name="name" size="lg" required clearable={false} className="w-full" />
          </div>
          <div>
            <label htmlFor="new-report-description" className={labelClass}>
              Descrição (opcional)
            </label>
            <GlassInput id="new-report-description" name="description" size="lg" clearable={false} className="w-full" />
          </div>
          <div className="sm:col-span-2">
            <GlassButton type="submit" size="lg" material="tinted" className="bg-amber text-black">
              Criar relatório
            </GlassButton>
          </div>
        </ActionForm>
      </Panel>

      <Panel title="Relatórios cadastrados">
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead>
              <tr>
                <th className={thClass}>Nome</th>
                <th className={thClass}>Situação</th>
                <th className={thClass} />
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td className={tdClass}>
                    <p className="font-medium">{report.name}</p>
                    {report.description && <p className="text-xs text-muted">{report.description}</p>}
                  </td>
                  <td className={tdClass}>
                    <span className={`${pillClass} ${report.isActive ? "border-amber/60 text-amber-soft" : "border-border text-muted"}`}>
                      {report.isActive ? "Ativo" : "Desativado"}
                    </span>
                  </td>
                  <td className={`${tdClass} text-right`}>
                    <Link href={`/admin/reports/${report.id}`} className="text-sm text-amber-soft hover:underline">
                      Gerenciar acesso
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
