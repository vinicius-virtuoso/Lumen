import type { Metadata } from "next";
import Link from "next/link";
import { createReport } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { PageHeader, Panel, tableClass, tdClass, thClass } from "@/components/admin/ui";
import { AnimatedBadge } from "@/components/motion/animated-badge";
import { Button } from "@/components/motion/button/base";
import { Input } from "@/components/motion/input";
import { apiFetch } from "@/lib/api";
import { requireRole } from "@/lib/guard";
import type { ReportSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Gerenciar relatórios" };

export default async function AdminReportsPage() {
  await requireRole("ADMIN", "MANAGER");
  const reports = await apiFetch<ReportSummary[]>("/reports");

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Gerenciar relatórios" description="Cadastre relatórios, ative ou desative e controle quem pode vê-los." />

      <Panel title="Novo relatório">
        <ActionForm action={createReport} className="grid gap-4 sm:grid-cols-2">
          <Input label="Nome" name="name" required />
          <Input label="Descrição (opcional)" name="description" />
          <div className="sm:col-span-2">
            <Button type="submit" size="md">
              Criar relatório
            </Button>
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
                <th className={thClass}>
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.id}>
                  <td className={tdClass}>
                    <p className="font-medium">{report.name}</p>
                    {report.description && <p className="text-xs text-muted-foreground">{report.description}</p>}
                  </td>
                  <td className={tdClass}>
                    <AnimatedBadge status={report.isActive ? "success" : "neutral"}>{report.isActive ? "Ativo" : "Desativado"}</AnimatedBadge>
                  </td>
                  <td className={`${tdClass} text-right`}>
                    <Link href={`/admin/reports/${report.id}`} className="text-sm font-medium text-primary hover:underline">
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
