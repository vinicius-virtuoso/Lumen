import Link from "next/link";
import { notFound } from "next/navigation";
import { WidgetCard } from "@/components/charts/widget-card";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { ReportView } from "@/lib/types";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let report: ReportView;
  try {
    report = await apiFetch<ReportView>(`/reports/${id}/view`);
  } catch (error) {
    // The API answers 404 for a report that does not exist or that this user may not see (same answer on purpose),
    // and 400 for an id that is not a UUID.
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/reports" className="text-sm text-muted hover:text-foreground">
        ← Relatórios
      </Link>
      <div className="mt-4 mb-8 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{report.title}</h1>
        {report.simulated && (
          <span className="rounded-full border border-amber/60 bg-amber/10 px-3 py-1 text-xs font-medium text-amber-soft">Dados simulados</span>
        )}
      </div>
      <p className="-mt-6 mb-8 text-sm text-muted">
        {report.lastRefreshedAt ? `Atualizado em ${formatDateTime(report.lastRefreshedAt)}` : "Ainda não foi atualizado."}
      </p>

      {report.embed ? (
        <p className="rounded-2xl border border-border bg-surface p-8 text-muted">
          A visualização do Power BI não está disponível nesta versão. O conector está implementado, mas ainda não foi validado contra um ambiente real.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {report.widgets.map((widget) => (
            <WidgetCard key={widget.title} widget={widget} />
          ))}
        </div>
      )}
    </div>
  );
}
