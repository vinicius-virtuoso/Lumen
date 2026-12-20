"use client";

import { useActionState } from "react";
import { signIn } from "@/app/actions/auth";
import { GlassButton, GlassInput } from "@/components/glass";

// Mirrors the accounts created by the API seed (apps/api/src/db/seed.ts); the web app cannot import from the API.
const TEST_PASSWORD = "lumen-demo";
const TEST_ACCOUNTS = [
  { role: "Administrador", email: "demo.admin@lumen.demo", hint: "Gerencia usuários, grupos e relatórios" },
  { role: "Gestor", email: "demo.gestor@lumen.demo", hint: "Gerencia relatórios, grupos e atualizações" },
  { role: "Usuário", email: "demo.usuario@lumen.demo", hint: "Vê só os relatórios liberados para ele" },
] as const;

const fieldLabel = "mb-2 block text-sm font-medium text-foreground";

export function LoginForm({ demo }: { demo: boolean }) {
  const [state, action, signingIn] = useActionState(signIn, null);

  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col gap-5">
        <div>
          <label htmlFor="email" className={fieldLabel}>
            E-mail
          </label>
          <GlassInput id="email" name="email" type="email" size="lg" autoComplete="username" required clearable={false} className="w-full" />
        </div>
        <div>
          <label htmlFor="password" className={fieldLabel}>
            Senha
          </label>
          <GlassInput id="password" name="password" type="password" size="lg" autoComplete="current-password" required clearable={false} className="w-full" />
        </div>
        <GlassButton type="submit" size="lg" material="tinted" className="w-full bg-amber text-black" disabled={signingIn}>
          Entrar
        </GlassButton>
      </form>

      <p role="alert" className="min-h-5 text-sm text-ember">
        {state?.error}
      </p>

      {demo && (
        <section aria-labelledby="demo-title" className="border-t border-border pt-6">
          <h2 id="demo-title" className="text-sm font-semibold text-amber-soft">
            Contas de teste
          </h2>
          <p className="mt-1 mb-4 text-xs text-muted">
            Dados fictícios, reiniciados de tempos em tempos. A senha de todas é <code className="text-foreground">{TEST_PASSWORD}</code>.
          </p>
          <ul className="flex flex-col gap-3">
            {TEST_ACCOUNTS.map(({ role, email, hint }) => (
              <li key={email} className="flex flex-col gap-0.5 text-sm">
                <span className="font-medium text-foreground">{role}</span>
                <code className="text-xs text-foreground">{email}</code>
                <span className="text-xs text-muted">{hint}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
