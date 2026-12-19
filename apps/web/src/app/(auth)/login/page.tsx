import type { Metadata } from "next";
import { demoModeOn } from "@/lib/config";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

// Reads DEMO_MODE per request, not at build time.
export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-2xl border border-border bg-surface p-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          <span className="text-amber-soft">Lumen</span> · Portal de relatórios
        </h1>
        <p className="mt-2 mb-8 text-sm text-muted">Entre para ver os relatórios liberados para você.</p>
        <LoginForm demo={demoModeOn()} />
      </div>
    </main>
  );
}
