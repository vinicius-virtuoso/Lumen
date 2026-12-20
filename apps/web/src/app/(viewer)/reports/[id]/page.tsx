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

  return (
    <>
      {/* The menu button of the layout floats over the left of this bar, hence the left padding. */}
      <header className="sticky top-0 z-20 grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-border bg-background/80 pr-4 pl-32 backdrop-blur sm:pr-6">
        <span aria-hidden />
        <h1 className="truncate text-center text-lg font-semibold tracking-tight">{report.title}</h1>
        <div className="flex items-center justify-end gap-3 text-right">
          {report.simulated && <AnimatedBadge status="info">Dados simulados</AnimatedBadge>}
          <p className="hidden text-xs text-muted-foreground sm:block">
            {report.lastRefreshedAt ? (
              <>
                Última atualização
                <br />
                <span className="text-sm font-medium text-foreground">{formatDateTime(report.lastRefreshedAt)}</span>
              </>
            ) : (
              "Ainda não foi atualizado."
            )}
          </p>
        </div>
      </header>

      <main className="px-4 py-6 sm:px-6">
        {report.embed ? (
          <p className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-8 text-sm text-muted-foreground">
            A visualização do Power BI não está disponível nesta versão. O conector está implementado, mas ainda não foi validado contra um ambiente real.
          </p>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3 lg:items-start 2xl:grid-cols-4">
            {report.widgets.map((widget) => (
              <WidgetCard key={widget.title} widget={widget} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
