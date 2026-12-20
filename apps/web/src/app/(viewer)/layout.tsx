import { redirect } from "next/navigation";
import { navFor } from "@/components/layout/nav";
import { ViewerMenu } from "@/components/layout/viewer-menu";
import { apiFetch } from "@/lib/api";
import { getSession } from "@/lib/session";
import type { ReportSummary } from "@/lib/types";

/** Full-screen shell for a report: no sidebar, just a thin bar whose menu switches report, navigates and signs out. */
export default async function ViewerLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const reports = await apiFetch<ReportSummary[]>("/reports");

  return (
    <div className="min-h-dvh">
      <ViewerMenu user={{ name: session.name, email: session.email, role: session.role }} reports={reports} nav={navFor(session.role)} />
      {children}
    </div>
  );
}
