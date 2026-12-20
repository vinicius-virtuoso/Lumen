import type { Metadata } from "next";
import { clearSchedule, runRefresh, saveSchedule } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { PageHeader, Panel, mutedClass } from "@/components/admin/ui";
import { AnimatedBadge } from "@/components/motion/animated-badge";
import { Button } from "@/components/motion/button/base";
import { Input } from "@/components/motion/input";
import { FormSelect } from "@/components/ui/form-select";
import { apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { requireRole } from "@/lib/guard";
import type { RefreshSchedule, RefreshState, ReportSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Atualizações" };

const FREQUENCIES = [
  { value: "daily", label: "Diária" },
  { value: "weekly", label: "Semanal" },
];

const describe = (schedule: RefreshSchedule) =>
  `${schedule.frequency === "daily" ? "Diária" : "Semanal"} às ${String(schedule.hour).padStart(2, "0")}:00 UTC`;

export default async function RefreshPage() {
  await requireRole("ADMIN", "MANAGER");
  const reports = await apiFetch<ReportSummary[]>("/reports");
  const states = await Promise.all(reports.map((report) => apiFetch<RefreshState>(`/reports/${report.id}/refresh`)));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Atualizações"
        description="Agende ou dispare a atualização dos dados de cada relatório. Com o provedor de demonstração, toda atualização é simulada: nenhum dado real é lido."
      />

      {reports.map((report, index) => {
        const { schedule, runs } = states[index];
        return (
          <Panel key={report.id} title={report.name}>
            <p className={schedule ? "text-sm font-medium" : mutedClass}>{schedule ? describe(schedule) : "Sem agendamento."}</p>
            {schedule && <p className="mt-0.5 text-xs text-muted-foreground">Próxima execução: {formatDateTime(schedule.nextRunAt)}</p>}

            <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-4">
              <ActionForm action={saveSchedule} resetOnSuccess={false} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="reportId" value={report.id} />
                <FormSelect label="Frequência" name="frequency" defaultValue={schedule?.frequency ?? "daily"} options={FREQUENCIES} className="w-44" />
                <Input label="Hora (UTC)" name="hour" type="number" min={0} max={23} defaultValue={String(schedule?.hour ?? 6)} required className="w-28" />
                <Button type="submit" variant="outline" size="md">
                  Salvar agendamento
                </Button>
              </ActionForm>
              <div className="flex items-center gap-3">
                {schedule && (
                  <ActionForm action={clearSchedule} resetOnSuccess={false}>
                    <input type="hidden" name="reportId" value={report.id} />
                    <Button type="submit" variant="ghost" size="md">
                      Remover agendamento
                    </Button>
                  </ActionForm>
                )}
                <ActionForm action={runRefresh} resetOnSuccess={false}>
                  <input type="hidden" name="reportId" value={report.id} />
                  <Button type="submit" size="md">
                    Atualizar agora
                  </Button>
                </ActionForm>
              </div>
            </div>

            <h3 className="mt-8 mb-2 text-sm font-medium text-muted-foreground">Últimas atualizações</h3>
            {runs.length === 0 ? (
              <p className={mutedClass}>Nenhuma atualização ainda.</p>
            ) : (
              <ul className="divide-y divide-border/60">
                {runs.slice(0, 5).map((run) => (
                  <li key={run.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 text-sm">
                    <span className="text-muted-foreground">{formatDateTime(run.startedAt)}</span>
                    <span>{run.trigger === "manual" ? "Manual" : "Agendada"}</span>
                    <AnimatedBadge size="sm" status={run.status === "succeeded" ? "success" : "danger"}>
                      {run.status === "succeeded" ? "Concluída" : "Falhou"}
                    </AnimatedBadge>
                    {run.simulated && (
                      <AnimatedBadge size="sm" status="info">
                        simulado
                      </AnimatedBadge>
                    )}
                    {run.message && <span className="text-xs text-muted-foreground">{run.message}</span>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
