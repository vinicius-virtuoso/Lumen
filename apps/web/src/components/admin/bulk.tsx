"use client";

import { useTransition } from "react";
import type { ActionResult } from "@/app/actions/admin";
import { toast } from "@/components/motion/animated-toast-stack";
import { Button } from "@/components/motion/button/base";

/** Runs one server action per item, one after the other (the API has no batch endpoint), and answers with one toast. */
export async function runBulk(action: (data: FormData) => Promise<ActionResult>, items: Array<Record<string, string>>, done: string) {
  let ok = 0;
  let firstError: string | undefined;
  for (const item of items) {
    const data = new FormData();
    for (const [key, value] of Object.entries(item)) data.set(key, value);
    const result = await action(data);
    if (result.ok) ok++;
    else firstError ??= result.error;
  }
  if (ok === items.length) toast.success(`${done} (${ok}).`);
  else toast.error(`${items.length - ok} de ${items.length} falharam`, { description: firstError });
}

export type BulkAction = { label: string; run: () => Promise<void>; danger?: boolean };

/** The bar that appears while rows are selected. */
export function BulkBar({ count, onClear, actions }: { count: number; onClear: () => void; actions: BulkAction[] }) {
  const [pending, startTransition] = useTransition();
  if (count === 0) return null;
  return (
    <div role="region" aria-label="Ações em lote" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 px-4 py-2.5">
      <p className="text-sm font-medium" aria-live="polite">
        {count} {count === 1 ? "selecionado" : "selecionados"}
        <button type="button" onClick={onClear} className="ml-3 text-sm font-normal text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
          Limpar
        </button>
      </p>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action.label}
            type="button"
            size="sm"
            variant={action.danger ? "destructive" : "outline"}
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await action.run();
                onClear();
              })
            }
          >
            {action.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** A table checkbox, labelled for screen readers. */
export function RowCheck({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <input type="checkbox" aria-label={label} checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-4 cursor-pointer accent-[var(--primary)]" />;
}
