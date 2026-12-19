import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-8">
      <h1 className="text-xl font-semibold">Relatório não encontrado</h1>
      <p className="mt-2 text-sm text-muted">Ele não existe ou você não tem acesso. Peça a um gestor para liberar, se for o caso.</p>
      <Link href="/reports" className="mt-6 inline-block text-sm text-amber-soft hover:underline">
        ← Voltar para os relatórios
      </Link>
    </div>
  );
}
