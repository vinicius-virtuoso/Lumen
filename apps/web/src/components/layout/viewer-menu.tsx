"use client";

import { FileBarChart, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { ThemeToggle } from "@/components/motion/theme-toggle";
import { cn } from "@/lib/utils";
import type { ReportSummary } from "@/lib/types";
import type { NavItem } from "./nav";
import { SignOutButton } from "./sign-out-button";

const ROLE_LABEL = { ADMIN: "Administrador", MANAGER: "Gestor", USER: "Usuário" } as const;

type Props = { user: { name: string; email: string; role: keyof typeof ROLE_LABEL }; reports: ReportSummary[]; nav: NavItem[] };

export function ViewerMenu({ user, reports, nav }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const pathname = usePathname();
  const panelId = useId();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const shown = reports.filter((report) => report.name.toLowerCase().includes(query.trim().toLowerCase()));
  const adminLinks = nav.filter((item) => item.href !== "/reports");

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="fixed top-2 left-3 z-40 inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-muted"
      >
        {open ? <X aria-hidden className="size-4" /> : <Menu aria-hidden className="size-4" />}
        Menu
      </button>

      {open && (
        <>
          <button type="button" aria-label="Fechar menu" tabIndex={-1} onClick={() => setOpen(false)} className="fixed inset-0 z-30 cursor-default bg-black/20" />
          <div id={panelId} className="fixed top-14 left-3 z-40 flex max-h-[calc(100dvh-4.5rem)] w-[min(24rem,calc(100vw-1.5rem))] flex-col gap-4 overflow-y-auto rounded-2xl border border-border bg-card p-4 shadow-xl">
            <label className="relative block">
              <span className="sr-only">Buscar relatório</span>
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar relatório…"
                className="h-10 w-full rounded-lg border border-border bg-muted/50 pr-3 pl-9 text-sm outline-none focus-visible:border-primary"
              />
            </label>

            <nav aria-label="Relatórios" className="flex max-h-60 flex-col gap-1 overflow-y-auto">
              {shown.length === 0 && <p className="px-2 py-3 text-sm text-muted-foreground">Nenhum relatório encontrado.</p>}
              {shown.map((report) => {
                const href = `/reports/${report.id}`;
                const active = pathname === href;
                return (
                  <Link
                    key={report.id}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-2 py-2 text-sm transition-colors",
                      active ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted",
                    )}
                  >
                    <FileBarChart aria-hidden className="size-4 shrink-0" />
                    <span className="truncate">{report.name}</span>
                  </Link>
                );
              })}
              <Link href="/reports" className="mt-1 px-2 py-1 text-xs font-medium text-primary hover:underline">
                Ver todos os relatórios
              </Link>
            </nav>

            <div className="rounded-xl bg-muted/60 p-3">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              <p className="mt-1 text-xs font-medium text-primary">{ROLE_LABEL[user.role]}</p>
            </div>

            {adminLinks.length > 0 && (
              <nav aria-label="Administração" className="flex flex-col gap-0.5">
                {adminLinks.map((item) => (
                  <Link key={item.href} href={item.href} className="rounded-lg px-2 py-2 text-sm transition-colors hover:bg-muted">
                    {item.label}
                  </Link>
                ))}
              </nav>
            )}

            <div className="flex items-center gap-2 border-t border-border pt-3">
              <ThemeToggle variant="circle" start="center" className="size-8 shrink-0 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" />
              <SignOutButton />
            </div>
          </div>
        </>
      )}
    </>
  );
}
