import type { Metadata } from "next";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { ReportSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Relatórios" };

export default async function ReportsPage() {
  const reports = await apiFetch<ReportSummary[]>("/reports");

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold tracking-tight">Relatórios</h1>
      <p className="mt-1 mb-8 text-sm text-muted">Os relatórios que você pode ver.</p>

      {reports.length === 0 ? (
        <p className="rounded-2xl border border-border bg-surface p-8 text-muted">Nenhum relatório disponível para você ainda. Peça acesso a um gestor.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {reports.map((report) => (
            <li key={report.id}>
              <Link
                href={`/reports/${report.id}`}
                className="block h-full rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-amber/50 hover:bg-surface-raised"
              >
                <h2 className="text-lg font-medium">{report.name}</h2>
                {report.description && <p className="mt-2 text-sm text-muted">{report.description}</p>}
                {!report.isActive && <p className="mt-3 inline-block rounded-full border border-border px-2 py-0.5 text-xs text-muted">Desativado</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
