import { ArrowLeft, BarChart3, ShieldCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/layout/brand-mark";
import { demoModeOn } from "@/lib/config";
import { tintAt } from "@/lib/tints";
import { cn } from "@/lib/utils";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

// Reads DEMO_MODE per request, not at build time.
export const dynamic = "force-dynamic";

const POINTS = [
  { icon: Users, title: "Acesso por grupo e por pessoa", text: "Cada usuário vê só os relatórios liberados para ele ou para um grupo dele." },
  { icon: BarChart3, title: "Dados sempre à mão", text: "Agende ou dispare a atualização de cada relatório e acompanhe o histórico." },
  { icon: ShieldCheck, title: "Tudo auditado", text: "Quem liberou, removeu ou alterou algo fica registrado." },
] as const;

export default function LoginPage() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-6xl items-center gap-16 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_28rem]">
      <section className="hidden flex-col gap-10 lg:flex">
        <Link href="/" className="flex w-fit items-center gap-3">
          <BrandMark className="size-10" />
          <span className="text-2xl font-semibold tracking-tight">Lumen</span>
        </Link>
        <div>
          <h2 className="max-w-md text-4xl leading-tight font-semibold tracking-tight text-balance">
            Os relatórios certos para <span className="text-primary">as pessoas certas.</span>
          </h2>
          <ul className="mt-10 flex max-w-md flex-col gap-6">
            {POINTS.map(({ icon: Icon, title, text }, index) => (
              <li key={title} className="flex gap-4">
                <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tintAt(index).bg, tintAt(index).ink)}>
                  <Icon className="size-5" />
                </span>
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">Projeto de portfólio com dados fictícios.</p>
      </section>

      <section className="flex flex-col gap-4">
        <Link href="/" className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft aria-hidden className="size-4" />
          Voltar ao início
        </Link>
        <div className="rounded-3xl border border-border bg-card p-8 shadow-[0_24px_60px_-32px_rgb(0_0_0/0.3)]">
          <BrandMark className="mb-5 size-10 lg:hidden" />
          <h1 className="text-2xl font-semibold tracking-tight">Entrar no Lumen</h1>
          <p className="mt-1.5 mb-7 text-sm text-muted-foreground">Entre para ver os relatórios liberados para você.</p>
          <LoginForm demo={demoModeOn()} />
        </div>
      </section>
    </main>
  );
}
