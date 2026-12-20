import { notFound } from "next/navigation";
import { WidgetCard } from "@/components/reports/widget-card";
import { AnimatedBadge } from "@/components/motion/animated-badge";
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

  const indicators = report.widgets.filter((widget) => widget.kind === "kpi");
  const charts = report.widgets.filter((widget) => widget.kind !== "kpi");

  return (
    <>
      {/* The menu button of the layout floats over the left of this bar, hence the left padding. */}
      <header className="sticky top-0 z-20 flex min-h-14 flex-wrap items-center gap-x-4 gap-y-0.5 border-b border-border bg-background/80 py-2 pr-4 pl-28 backdrop-blur sm:pr-6 sm:pl-32">
        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight">{report.title}</h1>
        <div className="flex basis-full items-center gap-3 sm:basis-auto">
          {report.simulated && <AnimatedBadge status="info">Dados simulados</AnimatedBadge>}
          <p className="text-xs text-muted-foreground">
            {report.lastRefreshedAt ? `Atualizado em ${formatDateTime(report.lastRefreshedAt)}` : "Sem atualização registrada."}
          </p>
        </div>
      </header>

      <main className="flex flex-col gap-6 px-4 py-6 sm:px-6">
        {report.embed ? (
          <p className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-8 text-sm text-muted-foreground">
            A visualização do Power BI não está disponível nesta versão. O conector está implementado, mas ainda não foi validado contra um ambiente real.
          </p>
        ) : (
          <>
            {indicators.length > 0 && (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {indicators.map((widget, index) => (
                  <WidgetCard key={widget.title} widget={widget} tint={index} />
                ))}
              </div>
            )}
            {charts.length > 0 && (
              <div className="grid gap-6 lg:grid-cols-2">
                {charts.map((widget, index) => (
                  <WidgetCard key={widget.title} widget={widget} className={index === charts.length - 1 && charts.length % 2 === 1 ? "lg:col-span-2" : undefined} />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
