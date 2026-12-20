"use client";

import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";
import { Button } from "@/components/motion/button/base";
import { Input } from "@/components/motion/input";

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
        <p role="alert" className="min-h-5 text-sm text-destructive">
          {state?.error}
        </p>
        <Button type="submit" size="lg" className="w-full" disabled={signingIn}>
          Entrar
        </Button>
      </form>

      {demo && (
        <section aria-labelledby="demo-title" className="rounded-xl border border-border bg-muted/50 p-4">
          <h2 id="demo-title" className="text-sm font-semibold">
            Contas de teste
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Dados fictícios, reiniciados de tempos em tempos. A senha de todas é <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">{TEST_PASSWORD}</code>.
          </p>
          <ul className="mt-4 flex flex-col gap-3">
            {TEST_ACCOUNTS.map(({ role, email, hint }) => (
              <li key={email} className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{role}</span>
                <code className="font-mono text-xs">{email}</code>
                <span className="text-xs text-muted-foreground">{hint}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
