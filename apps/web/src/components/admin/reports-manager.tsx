"use client";

import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { createReport, grantPermission, revokePermission, setReportActive } from "@/app/actions/admin";
import { Button } from "@/components/motion/button/base";
import { CenterMorphModal, CenterMorphModalClose, CenterMorphModalContent, CenterMorphModalTrigger } from "@/components/motion/center-morph-modal";
import { Input } from "@/components/motion/input";
import { cn } from "@/lib/utils";
import { ActionForm } from "./action-form";
import { mutedClass, pillClass, tableClass, tdClass, thClass } from "./ui";

export type ReportRow = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  groups: Array<{ id: string; name: string }>;
  people: number;
  /** Already worded for people, e.g. "Diária às 06:00 UTC"; null when nothing is scheduled. */
  schedule: string | null;
};

type Props = { rows: ReportRow[]; groups: Array<{ id: string; name: string }> };
type View = "list" | "matrix";
type Filter = "all" | "active" | "inactive";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Ativos" },
  { value: "inactive", label: "Desativados" },
];

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: Array<{ value: T; label: string }>; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn("rounded-md px-3 py-1.5 text-sm font-medium transition-colors", value === option.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function ActiveSwitch({ row }: { row: ReportRow }) {
  return (
    <ActionForm action={setReportActive} resetOnSuccess={false}>
      <input type="hidden" name="id" value={row.id} />
      <input type="hidden" name="isActive" value={String(!row.isActive)} />
      <button
        type="submit"
        role="switch"
        aria-checked={row.isActive}
        aria-label={`${row.name}: ${row.isActive ? "ativo, clique para desativar" : "desativado, clique para ativar"}`}
        className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", row.isActive ? "bg-primary" : "bg-border-strong")}
      >
        <span aria-hidden className={cn("absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform", row.isActive && "translate-x-5")} />
      </button>
    </ActionForm>
  );
}

function NewReport() {
  const [open, setOpen] = useState(false);
  return (
    <CenterMorphModal open={open} onOpenChange={setOpen} labels={{ close: "Fechar", dismiss: "Fechar janela" }}>
      <CenterMorphModalTrigger>
        <Button type="button" size="md">
          <Plus aria-hidden className="size-4" />
          Novo relatório
        </Button>
      </CenterMorphModalTrigger>
      <CenterMorphModalContent ariaLabel="Novo relatório" className="w-[min(92vw,28rem)] p-6">
        <h2 className="text-lg font-semibold tracking-tight">Novo relatório</h2>
        <p className="mt-1 text-sm text-muted-foreground">Ele nasce ativo e sem ninguém com acesso. Libere depois.</p>
        <ActionForm action={createReport} onSuccess={() => setOpen(false)} className="mt-5 flex flex-col gap-4">
          <Input label="Nome" name="name" required />
          <Input label="Descrição (opcional)" name="description" />
          <div className="mt-2 flex justify-end gap-3">
            <CenterMorphModalClose>
              <Button type="button" variant="outline" size="md">
                Cancelar
              </Button>
            </CenterMorphModalClose>
            <Button type="submit" size="md">
              Criar relatório
            </Button>
          </div>
        </ActionForm>
      </CenterMorphModalContent>
    </CenterMorphModal>
  );
}

function List({ rows }: { rows: ReportRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className={tableClass}>
        <thead>
          <tr>
            <th className={thClass}>Relatório</th>
            <th className={thClass}>Quem vê</th>
            <th className={cn(thClass, "hidden sm:table-cell")}>Atualização</th>
            <th className={thClass}>Ativo</th>
            <th className={thClass}>
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={row.isActive ? undefined : "opacity-70"}>
              <td className={tdClass}>
                <p className="font-medium">{row.name}</p>
                {row.description && <p className="text-xs text-muted-foreground">{row.description}</p>}
              </td>
              <td className={tdClass}>
                {row.groups.length === 0 && row.people === 0 ? (
                  <span className={mutedClass}>Ninguém ainda</span>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {row.groups.slice(0, 2).map((group) => (
                      <span key={group.id} className={pillClass}>
                        {group.name}
                      </span>
                    ))}
                    {row.groups.length > 2 && <span className={pillClass}>+{row.groups.length - 2}</span>}
                    {row.people > 0 && <span className="text-xs text-muted-foreground">{row.people === 1 ? "1 pessoa" : `${row.people} pessoas`}</span>}
                  </div>
                )}
              </td>
              <td className={cn(tdClass, "hidden text-muted-foreground sm:table-cell")}>{row.schedule ?? "—"}</td>
              <td className={tdClass}>
                <ActiveSwitch row={row} />
              </td>
              <td className={cn(tdClass, "text-right")}>
                <Link href={`/admin/reports/${row.id}`} className="text-sm font-medium text-primary hover:underline">
                  Gerenciar
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Matrix({ rows, groups }: { rows: ReportRow[]; groups: Props["groups"] }) {
  if (groups.length === 0) return <p className={mutedClass}>Ainda não há grupos. Crie um em Grupos para liberar relatórios em bloco.</p>;

  return (
    <div className="overflow-x-auto">
      <table className={tableClass}>
        <thead>
          <tr>
            <th className={thClass}>Relatório</th>
            {groups.map((group) => (
              <th key={group.id} className={cn(thClass, "text-center")}>
                {group.name}
              </th>
            ))}
            <th className={cn(thClass, "text-center")}>Pessoas</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={row.isActive ? undefined : "opacity-70"}>
              <td className={cn(tdClass, "font-medium")}>{row.name}</td>
              {groups.map((group) => {
                const has = row.groups.some((granted) => granted.id === group.id);
                return (
                  <td key={group.id} className={cn(tdClass, "text-center")}>
                    <ActionForm action={has ? revokePermission : grantPermission} resetOnSuccess={false}>
                      <input type="hidden" name="reportId" value={row.id} />
                      <input type="hidden" name="targetType" value="group" />
                      <input type="hidden" name="targetId" value={group.id} />
                      <button
                        type="submit"
                        aria-pressed={has}
                        aria-label={`${group.name} ${has ? "vê" : "não vê"} ${row.name}. ${has ? "Remover acesso" : "Liberar acesso"}`}
                        className={cn("mx-auto grid size-8 place-items-center rounded-full border transition-colors", has ? "border-primary bg-primary text-primary-foreground" : "border-border text-transparent hover:border-primary hover:text-primary/40")}
                      >
                        <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m3.5 8.5 3 3 6-7" />
                        </svg>
                      </button>
                    </ActionForm>
                  </td>
                );
              })}
              <td className={cn(tdClass, "text-center text-muted-foreground")}>
                <Link href={`/admin/reports/${row.id}`} className="hover:text-foreground hover:underline">
                  {row.people}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-xs text-muted-foreground">Cada marca é uma liberação para o grupo inteiro. Liberações individuais ficam na coluna Pessoas.</p>
    </div>
  );
}

export function ReportsManager({ rows, groups }: Props) {
  const [view, setView] = useState<View>("list");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const shown = rows.filter((row) => {
    if (filter === "active" && !row.isActive) return false;
    if (filter === "inactive" && row.isActive) return false;
    return row.name.toLowerCase().includes(query.trim().toLowerCase());
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label="Visualização" value={view} onChange={setView} options={[{ value: "list", label: "Lista" }, { value: "matrix", label: "Matriz de acesso" }]} />
          <label className="relative">
            <span className="sr-only">Buscar relatório</span>
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar relatório…" className="h-9 w-56 rounded-lg border border-border bg-card pr-3 pl-9 text-sm outline-none focus-visible:border-primary" />
          </label>
          {view === "list" && <Segmented label="Situação" value={filter} onChange={setFilter} options={FILTERS} />}
        </div>
        <NewReport />
      </div>

      <section aria-label={view === "list" ? "Relatórios cadastrados" : "Matriz de acesso"} className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
        {shown.length === 0 ? <p className={mutedClass}>Nenhum relatório encontrado.</p> : view === "list" ? <List rows={shown} /> : <Matrix rows={shown} groups={groups} />}
      </section>
    </div>
  );
}
