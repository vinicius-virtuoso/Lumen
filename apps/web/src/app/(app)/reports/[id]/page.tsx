import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WidgetCard } from "@/components/reports/widget-card";
import { PageHeader } from "@/components/admin/ui";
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
    <div className="flex flex-col gap-8">
      <Link href="/reports" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft aria-hidden className="size-4" />
        Relatórios
      </Link>
      <PageHeader
        title={report.title}
        description={report.lastRefreshedAt ? `Atualizado em ${formatDateTime(report.lastRefreshedAt)}` : "Ainda não foi atualizado."}
        actions={report.simulated ? <AnimatedBadge status="info">Dados simulados</AnimatedBadge> : undefined}
      />

      {report.embed ? (
        <p className="rounded-2xl border border-border bg-card p-8 text-sm text-muted-foreground">
          A visualização do Power BI não está disponível nesta versão. O conector está implementado, mas ainda não foi validado contra um ambiente real.
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
          {report.widgets.map((widget) => (
            <WidgetCard key={widget.title} widget={widget} />
          ))}
        </div>
      )}
    </div>
  );
}
