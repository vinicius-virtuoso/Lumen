import type { Metadata } from "next";
import { PageHeader, tableClass, tdClass, thClass } from "@/components/admin/ui";
import { apiFetch } from "@/lib/api";
import { auditLabel } from "@/lib/audit-labels";
import { formatDateTime } from "@/lib/format";
import { requireRole } from "@/lib/guard";
import type { AuditEntry } from "@/lib/types";

export const metadata: Metadata = { title: "Auditoria" };

const details = (metadata: AuditEntry["metadata"]) =>
  metadata
    ? Object.entries(metadata)
        .map(([key, value]) => `${key}: ${String(value)}`)
        .join(" · ")
    : "";

export default async function AuditPage() {
  await requireRole("ADMIN", "MANAGER");
  const entries = await apiFetch<AuditEntry[]>("/audit"); // newest first, as the API orders it

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Auditoria" description="O que mudou, quem mudou e quando. Os registros mais recentes aparecem primeiro." />
      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
        <table className={tableClass}>
          <thead>
            <tr>
              <th className={`${thClass} px-5`}>Quando</th>
              <th className={thClass}>Quem</th>
              <th className={thClass}>Ação</th>
              <th className={thClass}>Detalhes</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td className={`${tdClass} whitespace-nowrap px-5 text-muted-foreground`}>{formatDateTime(entry.createdAt)}</td>
                <td className={tdClass}>{entry.actorName ?? "—"}</td>
                <td className={`${tdClass} font-medium`}>{auditLabel(entry.action)}</td>
                <td className={`${tdClass} font-mono text-xs text-muted-foreground`}>{details(entry.metadata)}</td>
              </tr>
            ))}
            {entries.length === 0 && (
              <tr>
                <td colSpan={4} className={`${tdClass} px-5 text-muted-foreground`}>
                  Nenhum registro ainda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
