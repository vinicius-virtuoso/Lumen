import { redirect } from "next/navigation";
import { GlassToaster } from "@/components/glass";
import { navFor } from "@/components/layout/nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { getSession } from "@/lib/session";

const ROLE_LABEL = { ADMIN: "Administrador", MANAGER: "Gestor", USER: "Usuário" } as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="grid h-dvh grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="flex min-h-0 flex-col gap-6 border-r border-border bg-surface p-4">
        <div>
          <p className="text-lg font-semibold tracking-tight text-amber-soft">Lumen</p>
          <p className="text-xs text-muted">Portal de relatórios</p>
        </div>
        <SidebarNav items={navFor(session.role)} />
        <div className="mt-auto flex flex-col gap-3">
          <div className="rounded-lg border border-border bg-surface-raised p-3">
            <p className="truncate text-sm font-medium">{session.name}</p>
            <p className="truncate text-xs text-muted">{ROLE_LABEL[session.role]}</p>
          </div>
          <SignOutButton />
        </div>
      </aside>
      <main className="min-h-0 overflow-x-hidden overflow-y-auto p-8">{children}</main>
      <GlassToaster />
    </div>
  );
}
