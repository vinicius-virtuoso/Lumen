"use client";

import { useActionState } from "react";
import { demoSignIn, signIn } from "@/app/actions/auth";
import { GlassButton, GlassInput } from "@/components/glass";

const DEMO_ROLES = [
  { role: "ADMIN", label: "Entrar como administrador", hint: "Gerencia usuários, grupos e relatórios" },
  { role: "MANAGER", label: "Entrar como gestor", hint: "Gerencia relatórios, grupos e atualizações" },
  { role: "USER", label: "Entrar como usuário", hint: "Vê só os relatórios liberados para ele" },
] as const;

const fieldLabel = "mb-2 block text-sm font-medium text-foreground";

export function LoginForm({ demo }: { demo: boolean }) {
  const [signInState, signInAction, signingIn] = useActionState(signIn, null);
  const [demoState, demoAction, enteringDemo] = useActionState(demoSignIn, null);
  const error = signInState?.error ?? demoState?.error;

  return (
    <div className="flex flex-col gap-4">
      <form action={signInAction} className="flex flex-col gap-5">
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
        {error}
      </p>

      {demo && (
        <section aria-labelledby="demo-title" className="border-t border-border pt-6">
          <h2 id="demo-title" className="text-sm font-semibold text-amber-soft">
            Explorar a demonstração
          </h2>
          <p className="mt-1 mb-4 text-xs text-muted">Contas de exemplo com dados fictícios, reiniciados de tempos em tempos.</p>
          <div className="flex flex-col gap-3">
            {DEMO_ROLES.map(({ role, label, hint }) => (
              <form key={role} action={demoAction} className="flex flex-col gap-1">
                <input type="hidden" name="role" value={role} />
                <GlassButton type="submit" size="md" className="w-full" disabled={enteringDemo}>
                  {label}
                </GlassButton>
                <span className="px-1 text-xs text-muted">{hint}</span>
              </form>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
