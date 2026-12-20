"use client";

import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";
import { Button } from "@/components/motion/button/base";
import { Input } from "@/components/motion/input";
import { tintAt } from "@/lib/tints";
import { cn } from "@/lib/utils";

// Mirrors the accounts created by the API seed (apps/api/src/db/seed.ts); the web app cannot import from the API.
const TEST_PASSWORD = "lumen-demo";
const TEST_ACCOUNTS = [
  { role: "Administrador", email: "demo.admin@lumen.demo", hint: "Gerencia usuários, grupos e relatórios" },
  { role: "Gestor", email: "demo.gestor@lumen.demo", hint: "Gerencia relatórios, grupos e atualizações" },
  { role: "Usuário", email: "demo.usuario@lumen.demo", hint: "Vê só os relatórios liberados para ele" },
] as const;

export function LoginForm({ demo }: { demo: boolean }) {
  const [state, action, signingIn] = useActionState(signIn, null);

  return (
    <div className="flex flex-col gap-6">
      <form action={action} className="flex flex-col gap-5">
        <Input label="E-mail" name="email" type="email" autoComplete="username" required placeholder="voce@empresa.com" />
        <Input label="Senha" name="password" type="password" autoComplete="current-password" required />
        <p role="alert" className="text-sm text-destructive empty:hidden">
          {state?.error}
        </p>
        <Button type="submit" size="lg" className="w-full" disabled={signingIn}>
          Entrar
        </Button>
      </form>

      {demo && (
        <section aria-labelledby="demo-title" className="rounded-2xl bg-muted p-4">
          <h2 id="demo-title" className="text-sm font-semibold">
            Contas de teste
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Dados fictícios, reiniciados de tempos em tempos. A senha de todas é <code className="rounded bg-card px-1.5 py-0.5 font-mono text-foreground">{TEST_PASSWORD}</code>.
          </p>
          <ul className="mt-3 flex flex-col divide-y divide-border">
            {TEST_ACCOUNTS.map(({ role, email, hint }, index) => (
              <li key={email} className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", tintAt(index).bg, tintAt(index).ink)}>{role}</span>
                  <code className="font-mono text-xs">{email}</code>
                </span>
                <span className="text-xs text-muted-foreground">{hint}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
