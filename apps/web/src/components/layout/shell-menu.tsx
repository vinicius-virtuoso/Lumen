import { redirect } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { getSession } from "@/lib/session";
import type { ReportSummary } from "@/lib/types";
import { navFor } from "./nav";
import { ViewerMenu } from "./viewer-menu";

/** The menu every signed-in screen shares; also the one place that sends a signed-out visitor to the login. */
export async function ShellMenu() {
  const session = await getSession();
  if (!session) redirect("/login");
  const reports = await apiFetch<ReportSummary[]>("/reports");

  return <ViewerMenu user={{ name: session.name, email: session.email, role: session.role }} reports={reports} nav={navFor(session.role)} />;
}
