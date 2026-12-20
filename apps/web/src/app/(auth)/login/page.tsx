import { BarChart3, ShieldCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import { demoModeOn } from "@/lib/config";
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
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="hidden flex-col justify-center gap-10 px-16 py-12 lg:flex xl:px-24">
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid size-10 place-items-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">
            L
          </span>
          <span className="text-2xl font-semibold tracking-tight">Lumen</span>
        </div>
        <div>
          <h2 className="max-w-md text-4xl leading-tight font-semibold tracking-tight">
            Os relatórios certos para <span className="text-primary">as pessoas certas.</span>
          </h2>
          <ul className="mt-10 flex max-w-md flex-col gap-6">
            {POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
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

      <section className="flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card/85 p-8 shadow-lg backdrop-blur">
          <h1 className="text-2xl font-semibold tracking-tight">Entrar no Lumen</h1>
          <p className="mt-1.5 mb-8 text-sm text-muted-foreground">Entre para ver os relatórios liberados para você.</p>
          <LoginForm demo={demoModeOn()} />
        </div>
      </section>
    </main>
  );
}
