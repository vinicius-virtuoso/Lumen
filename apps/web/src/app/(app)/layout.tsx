import { redirect } from "next/navigation";
import { BrandMark } from "@/components/layout/brand-mark";
import { navFor } from "@/components/layout/nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { ThemeToggle } from "@/components/motion/theme-toggle";
import { getSession } from "@/lib/session";

const ROLE_LABEL = { ADMIN: "Administrador", MANAGER: "Gestor", USER: "Usuário" } as const;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4 border-b border-border bg-card px-4 py-4 lg:sticky lg:top-0 lg:h-dvh lg:gap-8 lg:border-r lg:border-b-0 lg:py-5">
        <div className="flex items-center gap-3 px-2">
          <BrandMark className="size-9" />
          <div className="leading-tight">
            <p className="text-base font-semibold tracking-tight">Lumen</p>
            <p className="text-xs text-muted-foreground">Portal de relatórios</p>
          </div>
        </div>
        <SidebarNav items={navFor(session.role)} />
        <div className="flex items-center gap-3 rounded-xl border border-border p-3 lg:mt-auto lg:flex-col lg:items-stretch">
          <div className="flex min-w-0 flex-1 items-center gap-3 lg:flex-none">
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">
              {initials(session.name)}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium">{session.name}</p>
              <p className="truncate text-xs text-muted-foreground">{ROLE_LABEL[session.role]}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 lg:border-t lg:border-border lg:pt-3">
            <div className="flex items-center gap-1.5">
              <ThemeToggle variant="circle" start="center" className="size-8 shrink-0 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" />
              <span aria-hidden className="text-xs text-muted-foreground">
                Tema
              </span>
            </div>
            <SignOutButton />
          </div>
        </div>
      </aside>
      <main className="min-w-0 px-6 py-8 sm:px-10 lg:py-10">
        <div className="mx-auto w-full max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
