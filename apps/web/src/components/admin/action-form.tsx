"use client";

import { useRef, useTransition } from "react";
import type { ActionResult } from "@/app/actions/admin";
import { toast } from "@/components/motion/animated-toast-stack";

type Props = {
  action: (data: FormData) => Promise<ActionResult>;
  children: React.ReactNode;
  className?: string;
  /** Empty the fields after a success (not after an error, so the visitor can fix what they typed). Default true. */
  resetOnSuccess?: boolean;
  /** Runs after a successful action (e.g. to close the dialog the form lives in). */
  onSuccess?: () => void;
};

/** A form that runs a server action, answers with a toast and keeps the page's data fresh (the action revalidates). */
export function ActionForm({ action, children, className, resetOnSuccess = true, onSuccess }: Props) {
  const ref = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      ref={ref}
      className={className}
      aria-busy={pending}
      // onSubmit rather than `action={fn}`: React would reset the fields after every run, errors included.
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        startTransition(async () => {
          const result = await action(data);
          if (result.ok) {
            toast.success(result.message);
            if (resetOnSuccess) ref.current?.reset();
            onSuccess?.();
          } else {
            toast.error("Não foi possível concluir", { description: result.error });
          }
        });
      }}
    >
      {children}
    </form>
  );
}
