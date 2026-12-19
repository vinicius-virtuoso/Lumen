import type { Metadata } from "next";
import { clearSchedule, runRefresh, saveSchedule } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { PageHeader, Panel, labelClass, mutedClass, pillClass } from "@/components/admin/ui";
import { GlassButton, GlassInput, GlassSelect } from "@/components/glass";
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
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        title="Atualizações"
        description="Agende ou dispare a atualização dos dados de cada relatório. Com o provedor de demonstração, toda atualização é simulada: nenhum dado real é lido."
      />

      {reports.map((report, index) => {
        const { schedule, runs } = states[index];
        return (
          <Panel key={report.id} title={report.name}>
            <p className={schedule ? "text-sm" : mutedClass}>{schedule ? describe(schedule) : "Sem agendamento."}</p>
            {schedule && <p className="mb-2 text-xs text-muted">Próxima execução: {formatDateTime(schedule.nextRunAt)}</p>}

            <div className="mt-4 flex flex-wrap items-end gap-3">
              <ActionForm action={saveSchedule} resetOnSuccess={false} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="reportId" value={report.id} />
                <GlassSelect label="Frequência" name="frequency" defaultValue={schedule?.frequency ?? "daily"} options={FREQUENCIES} className="w-44" />
                <div className="w-28">
                  <label htmlFor={`hour-${report.id}`} className={labelClass}>
                    Hora (UTC)
                  </label>
                  <GlassInput id={`hour-${report.id}`} name="hour" type="number" min={0} max={23} size="lg" defaultValue={String(schedule?.hour ?? 6)} required clearable={false} className="w-full" />
                </div>
                <GlassButton type="submit" size="lg">
                  Salvar agendamento
                </GlassButton>
              </ActionForm>
              {schedule && (
                <ActionForm action={clearSchedule} resetOnSuccess={false}>
                  <input type="hidden" name="reportId" value={report.id} />
                  <GlassButton type="submit" size="lg">
                    Remover agendamento
                  </GlassButton>
                </ActionForm>
              )}
              <ActionForm action={runRefresh} resetOnSuccess={false}>
                <input type="hidden" name="reportId" value={report.id} />
                <GlassButton type="submit" size="lg" material="tinted" className="bg-amber text-black">
                  Atualizar agora
                </GlassButton>
              </ActionForm>
            </div>

            <h3 className="mt-6 mb-2 text-sm font-medium text-muted">Últimas atualizações</h3>
            {runs.length === 0 ? (
              <p className={mutedClass}>Nenhuma atualização ainda.</p>
            ) : (
              <ul className="divide-y divide-border/60">
                {runs.slice(0, 5).map((run) => (
                  <li key={run.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
                    <span className="text-muted">{formatDateTime(run.startedAt)}</span>
                    <span>{run.trigger === "manual" ? "Manual" : "Agendada"}</span>
                    <span className={run.status === "succeeded" ? "text-foreground" : "text-ember"}>{run.status === "succeeded" ? "Concluída" : "Falhou"}</span>
                    {run.simulated && <span className={`${pillClass} border-amber/60 text-amber-soft`}>simulado</span>}
                    {run.message && <span className="text-xs text-muted">{run.message}</span>}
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
