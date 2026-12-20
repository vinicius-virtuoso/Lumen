import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-24">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-card p-8 shadow-sm">
        <h1 className="text-xl font-semibold tracking-tight">Relatório não encontrado</h1>
        <p className="mt-2 text-sm text-muted-foreground">Ele não existe ou você não tem acesso. Peça a um gestor para liberar, se for o caso.</p>
        <Link href="/reports" className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          Voltar para os relatórios
        </Link>
      </div>
    </div>
  );
}
