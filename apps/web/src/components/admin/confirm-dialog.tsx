"use client";

import { useTransition } from "react";
import { Button } from "@/components/motion/button/base";
import { CenterMorphModal, CenterMorphModalClose, CenterMorphModalContent } from "@/components/motion/center-morph-modal";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirm: string;
  /** Runs when the visitor confirms; the dialog closes right after. */
  onConfirm: () => Promise<void>;
};

/** A destructive action behind a controlled dialog: nothing runs until the visitor confirms. */
export function ConfirmDialog({ open, onOpenChange, title, description, confirm, onConfirm }: Props) {
  const [pending, startTransition] = useTransition();
  return (
    <CenterMorphModal open={open} onOpenChange={onOpenChange} labels={{ close: "Fechar", dismiss: "Fechar janela" }}>
      <CenterMorphModalContent ariaLabel={title} className="w-[min(92vw,26rem)] p-6">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <CenterMorphModalClose>
            <Button type="button" variant="outline" size="md">
              Cancelar
            </Button>
          </CenterMorphModalClose>
          <Button
            type="button"
            variant="destructive"
            size="md"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await onConfirm();
                onOpenChange(false);
              })
            }
          >
            {confirm}
          </Button>
        </div>
      </CenterMorphModalContent>
    </CenterMorphModal>
  );
}
