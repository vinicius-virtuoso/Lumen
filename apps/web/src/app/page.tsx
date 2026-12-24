import { ArrowRight, BarChart3, CalendarClock, ClipboardList, GitBranch, KeyRound, Layers, ShieldCheck, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BrandMark } from "@/components/layout/brand-mark";
import { getSession } from "@/lib/session";
import { tintAt } from "@/lib/tints";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: { absolute: "Lumen · Portal de relatórios com permissões" },
  description: "Cada pessoa vê só os relatórios liberados para ela, por grupo ou individualmente. Projeto de portfólio com dados fictícios.",
};

// Reads the session cookie, so it cannot be prerendered.
export const dynamic = "force-dynamic";

const REPO = "https://github.com/vinicius-virtuoso/Lumen";

const FEATURES = [
  { icon: UsersRound, title: "Acesso por grupo e por pessoa", text: "Um usuário vê um relatório se ele ou algum grupo dele tiver acesso. Libere e remova pela tabela, sem sair da tela." },
  { icon: CalendarClock, title: "Atualizações agendadas", text: "A cada X minutos, a cada X horas, a cada X dias, diário ou semanal, em horário de Brasília. Ou atualize agora e veja o histórico." },
  { icon: KeyRound, title: "Três papéis", text: "Administrador, gestor e usuário. O perfil vem da conta e a API confere de novo a cada requisição." },
  { icon: ClipboardList, title: "Auditoria", text: "Quem liberou, removeu ou alterou algo fica registrado, e o registro sobrevive à exclusão do usuário." },
  { icon: Layers, title: "Provedor plugável", text: "Os relatórios vêm de um provedor. A demonstração usa dados sintéticos; o conector do Power BI existe, mas está desligado." },
  { icon: BarChart3, title: "Claro e escuro", text: "Interface com tema claro e escuro, pensada para tabela, filtro e ação em lote, não para enfeite." },
] as const;

const SECURITY = [
  ["Senhas", "Argon2id."],
  ["Sessão", "JWT de 15 minutos e token de renovação que gira a cada uso. Reusar um token girado revoga a sessão inteira."],
  ["Cookies", "httpOnly, SameSite=Lax e Secure em produção. O navegador nunca fala direto com a API."],
  ["Sem pistas", "Relatório inexistente e relatório sem permissão respondem o mesmo 404."],
  ["Limite de tentativas", "Por IP no login e no total, com helmet nos cabeçalhos."],
  ["A API manda", "O Next só decide para onde levar a pessoa; toda leitura e escrita é autorizada de novo na API."],
] as const;

const STACK = ["Next.js 16", "React 19", "NestJS 11", "PostgreSQL 16", "Drizzle", "TypeScript", "Tailwind v4", "zod", "pnpm + Turborepo", "Vitest e Jest"];

const SHOTS = [
  { src: "/landing/relatorio.jpg", alt: "Relatório com indicador, gráfico de linha e gráfico de barras", caption: "Relatório simulado, com indicadores e gráficos." },
  { src: "/landing/permissoes.jpg", alt: "Janela de acesso de um relatório, com grupos e usuários liberados", caption: "Quem vê cada relatório, por grupo ou por pessoa." },
  { src: "/landing/atualizacoes.jpg", alt: "Janela de agendamento com repetição, horário e histórico de atualizações", caption: "Agendamento flexível e histórico de execuções." },
] as const;

const button = "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-[background-color,opacity,transform] duration-150 active:scale-[0.97]";

function Frame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_60px_-28px_rgb(0_0_0/0.35)]", className)}>
      <div aria-hidden className="flex items-center gap-1.5 border-b border-border bg-muted px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
      </div>
      {children}
    </div>
  );
}

export default async function LandingPage() {
  const session = await getSession();
  const enter = session ? { href: "/reports", label: "Abrir os relatórios" } : { href: "/login", label: "Ver a demonstração" };

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark className="size-9" />
            <span className="text-lg font-semibold tracking-tight">Lumen</span>
          </Link>
          <nav aria-label="Seções" className="ml-4 hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#recursos" className="transition-colors hover:text-foreground">Recursos</a>
            <a href="#seguranca" className="transition-colors hover:text-foreground">Segurança</a>
            <a href="#stack" className="transition-colors hover:text-foreground">Como foi feito</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <a href={REPO} className="hidden h-10 items-center gap-2 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-flex">
              <GitBranch aria-hidden className="size-4" />
              GitHub
            </a>
            <Link href={enter.href} className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-[opacity,transform] hover:opacity-90 active:scale-[0.97]">
              {session ? "Abrir app" : "Entrar"}
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-16 pb-20 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:pt-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-tint-sand px-3.5 py-1.5 text-xs font-semibold text-tint-sand-ink">
              <span aria-hidden className="size-1.5 rounded-full bg-current" />
              Projeto de portfólio · dados fictícios
            </p>
            <h1 className="mt-6 text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.4rem]">
              Os relatórios certos para <span className="text-primary">as pessoas certas.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-pretty text-muted-foreground">
              Um portal em que administradores e gestores cadastram relatórios, decidem quem vê cada um e acompanham as atualizações dos dados. Cada pessoa abre só o que foi liberado para ela.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href={enter.href} className={cn(button, "bg-primary text-primary-foreground hover:opacity-90")}>
                {enter.label}
                <ArrowRight aria-hidden className="size-4" />
              </Link>
              <a href={REPO} className={cn(button, "border border-border-strong bg-card hover:bg-muted")}>
                <GitBranch aria-hidden className="size-4" />
                Ver o código
              </a>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">Sem cadastro: a tela de entrada lista três contas de teste.</p>
          </div>

          <Frame>
            <Image src="/landing/relatorio.jpg" alt={SHOTS[0].alt} width={1024} height={768} priority sizes="(min-width: 1024px) 560px, 100vw" className="h-auto w-full" />
          </Frame>
        </section>

        <section id="recursos" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-balance">O que ele faz</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">O essencial de um portal de relatórios, sem construtor de relatórios nem multi-tenancy: de propósito.</p>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }, index) => {
              const tint = tintAt(index);
              return (
                <li key={title} className="rounded-2xl border border-border bg-card p-6">
                  <span aria-hidden className={cn("grid size-11 place-items-center rounded-xl", tint.bg, tint.ink)}>
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-5 font-semibold tracking-tight">{title}</h3>
                  <p className="mt-2 text-sm text-pretty text-muted-foreground">{text}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-label="Telas" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-8 md:grid-cols-2">
            {SHOTS.slice(1).map((shot) => (
              <figure key={shot.src}>
                <Frame>
                  <Image src={shot.src} alt={shot.alt} width={1024} height={768} sizes="(min-width: 768px) 560px, 100vw" className="h-auto w-full" />
                </Frame>
                <figcaption className="mt-3 text-sm text-muted-foreground">{shot.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section id="seguranca" className="scroll-mt-20 border-y border-border bg-card py-20">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <span aria-hidden className="grid size-11 place-items-center rounded-xl bg-tint-sage text-tint-sage-ink">
                <ShieldCheck className="size-5" />
              </span>
              <h2 className="mt-5 text-3xl font-semibold tracking-tight text-balance">Segurança desde o começo</h2>
              <p className="mt-3 text-muted-foreground">As escolhas que mais pesam em um sistema em que cada pessoa só pode ver uma parte dos dados.</p>
            </div>
            <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {SECURITY.map(([term, text]) => (
                <div key={term}>
                  <dt className="font-semibold tracking-tight">{term}</dt>
                  <dd className="mt-1 text-sm text-pretty text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="stack" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <h2 className="text-3xl font-semibold tracking-tight">Como foi feito</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Monorepo com API NestJS, front em Next.js que guarda os tokens em cookies e chama a API pelo servidor, e esquemas compartilhados entre os dois lados. Testes de unidade, de integração contra um PostgreSQL de verdade e CI no GitHub.
          </p>
          <ul className="mt-8 flex flex-wrap gap-2.5">
            {STACK.map((item, index) => (
              <li key={item} className={cn("rounded-full px-4 py-2 text-sm font-medium", tintAt(index).bg, tintAt(index).ink)}>
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-12 rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h3 className="font-semibold tracking-tight">O que é e o que não é</h3>
            <p className="mt-2 max-w-3xl text-sm text-pretty text-muted-foreground">
              É um projeto de portfólio escrito do zero, com dados inventados. O conector do Power BI está implementado, mas nunca foi executado contra um tenant real: por isso vem desligado e a interface não desenha relatórios incorporados. Toda atualização na demonstração é marcada como simulada.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
          <div className="rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12">
            <h2 className="text-3xl font-semibold tracking-tight text-balance">Entre e explore.</h2>
            <p className="mx-auto mt-3 max-w-xl text-primary-foreground/80">Use a conta de administrador para liberar acessos, agendar uma atualização e olhar a auditoria. Depois entre como usuário e veja só o que foi liberado.</p>
            <Link href={enter.href} className={cn(button, "mt-8 bg-card text-foreground hover:opacity-90")}>
              {enter.label}
              <ArrowRight aria-hidden className="size-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-sm text-muted-foreground sm:px-6">
          <span>
            Lumen · projeto de portfólio com dados fictícios, por{" "}
            <a href="https://viniciusvirtuoso.com" className="underline underline-offset-4 hover:text-foreground">Vinicius Virtuoso</a>.
          </span>
          <a href={REPO} className="transition-colors hover:text-foreground">Código no GitHub</a>
        </div>
      </footer>
    </div>
  );
}
