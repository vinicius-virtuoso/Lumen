"use client";

import { clearSchedule, grantPermission, revokePermission, runRefresh, saveSchedule } from "@/app/actions/admin";
import { AnimatedBadge } from "@/components/motion/animated-badge";
import { Button } from "@/components/motion/button/base";
import { FormSelect } from "@/components/ui/form-select";
import { brasiliaHour, formatDateTime } from "@/lib/format";
import type { RefreshRun, RefreshSchedule } from "@/lib/types";
import { ActionForm } from "./action-form";
import { Dialog } from "./dialog";
import { ScheduleHour } from "./schedule-hour";
import { mutedClass } from "./ui";

const FREQUENCIES = [
  { value: "daily", label: "Diária" },
  { value: "weekly", label: "Semanal" },
];

type Named = { id: string; name: string; detail?: string };

export function ScheduleDialog({ open, onOpenChange, reportId, name, schedule, scheduleText, runs }: { open: boolean; onOpenChange: (open: boolean) => void; reportId: string; name: string; schedule: RefreshSchedule | null; scheduleText: string | null; runs: RefreshRun[] }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Agendamento: ${name}`} description="Com o provedor de demonstração, toda atualização é simulada: nenhum dado real é lido.">
      <p className={schedule ? "text-sm font-medium" : mutedClass}>{scheduleText ?? "Sem agendamento."}</p>
      {schedule && <p className="mt-0.5 text-xs text-muted-foreground">Próxima execução: {formatDateTime(schedule.nextRunAt)}</p>}

      <ActionForm action={saveSchedule} resetOnSuccess={false} className="mt-5 flex flex-wrap items-start gap-3">
        <input type="hidden" name="reportId" value={reportId} />
        <FormSelect label="Frequência" name="frequency" defaultValue={schedule?.frequency ?? "daily"} options={FREQUENCIES} className="w-40" />
        <ScheduleHour defaultValue={schedule ? Number(brasiliaHour(schedule.hour)) : 3} />
        <div className="self-end">
          <Button type="submit" variant="outline" size="md">
            Salvar agendamento
          </Button>
        </div>
      </ActionForm>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <ActionForm action={runRefresh} resetOnSuccess={false}>
          <input type="hidden" name="reportId" value={reportId} />
          <Button type="submit" size="md">
            Atualizar agora
          </Button>
        </ActionForm>
        {schedule && (
          <ActionForm action={clearSchedule} resetOnSuccess={false}>
            <input type="hidden" name="reportId" value={reportId} />
            <Button type="submit" variant="ghost" size="md">
              Remover agendamento
            </Button>
          </ActionForm>
        )}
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
    </Dialog>
  );
}

function Grants({ reportId, targetType, granted, options, label, empty }: { reportId: string; targetType: "group" | "user"; granted: Named[]; options: Array<{ value: string; label: string }>; label: string; empty: string }) {
  return (
    <>
      {granted.length === 0 ? (
        <p className={mutedClass}>{empty}</p>
      ) : (
        <ul className="divide-y divide-border/60">
          {granted.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-sm">
                {item.name} {item.detail && <span className="text-xs text-muted-foreground">{item.detail}</span>}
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
        <ActionForm action={grantPermission} className="mt-3 flex items-end gap-3">
          <input type="hidden" name="reportId" value={reportId} />
          <input type="hidden" name="targetType" value={targetType} />
          <FormSelect label={label} name="targetId" options={options} className="flex-1" />
          <Button type="submit" size="md">
            Liberar
          </Button>
        </ActionForm>
      )}
    </>
  );
}

export function AccessDialog({ open, onOpenChange, reportId, name, groups, people, allGroups, allUsers }: { open: boolean; onOpenChange: (open: boolean) => void; reportId: string; name: string; groups: Named[]; people: Named[]; allGroups: Named[]; allUsers: Named[] }) {
  const grantedGroups = new Set(groups.map((group) => group.id));
  const grantedUsers = new Set(people.map((person) => person.id));
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`Acesso: ${name}`} description="Gestores e administradores veem todos os relatórios. Um usuário vê este se ele ou algum grupo dele tiver acesso.">
      <h3 className="mb-1 text-sm font-medium">Grupos</h3>
      <Grants reportId={reportId} targetType="group" granted={groups} options={allGroups.filter((group) => !grantedGroups.has(group.id)).map((group) => ({ value: group.id, label: group.name }))} label="Liberar para um grupo" empty="Nenhum grupo tem acesso." />
      <h3 className="mt-8 mb-1 text-sm font-medium">Usuários com acesso individual</h3>
      <Grants reportId={reportId} targetType="user" granted={people} options={allUsers.filter((user) => !grantedUsers.has(user.id)).map((user) => ({ value: user.id, label: user.name }))} label="Liberar para um usuário" empty="Nenhum usuário tem acesso individual." />
    </Dialog>
  );
}
