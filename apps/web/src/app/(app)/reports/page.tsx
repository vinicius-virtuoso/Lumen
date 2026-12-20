import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/admin/ui";
import { Card, CARD_TARGET_CLASS } from "@/components/motion/card";
import { apiFetch } from "@/lib/api";
import type { ReportSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Relatórios" };

// Each report gets its own tint, so a list of similar cards can be told apart at a glance.
const TINTS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

const monogram = (name: string) =>
  name
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("") || name.slice(0, 2).toUpperCase();

export default async function ReportsPage() {
  const reports = await apiFetch<ReportSummary[]>("/reports");

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Relatórios" description="Os relatórios que você pode ver." />

      {reports.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Nenhum relatório disponível para você ainda. Peça acesso a um gestor.
        </p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {reports.map((report, index) => (
            <li key={report.id}>
              <Card interactive className="relative h-full">
                <div className="flex flex-col gap-4 px-6">
                  <div className="flex items-start justify-between">
                    <span
                      aria-hidden
                      className="grid size-11 place-items-center rounded-xl text-sm font-bold"
                      style={{ background: `color-mix(in oklch, ${TINTS[index % TINTS.length]} 18%, transparent)`, color: `color-mix(in oklch, ${TINTS[index % TINTS.length]} 70%, var(--foreground))` }}
                    >
                      {monogram(report.name)}
                    </span>
                    <ArrowUpRight aria-hidden className="size-4 text-muted-foreground" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold tracking-tight">
                      <Link href={`/reports/${report.id}`} className={CARD_TARGET_CLASS}>
                        {report.name}
                      </Link>
                    </h2>
                    {report.description && <p className="mt-1.5 text-sm text-muted-foreground">{report.description}</p>}
                  </div>
                  {!report.isActive && <p className="w-fit rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">Desativado</p>}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
