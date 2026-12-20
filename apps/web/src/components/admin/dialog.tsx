"use client";

import { CenterMorphModal, CenterMorphModalContent } from "@/components/motion/center-morph-modal";
import { cn } from "@/lib/utils";

/** A controlled dialog with a title, for forms that live inside a table row's menu. */
export function Dialog({ open, onOpenChange, title, description, children, className }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <CenterMorphModal open={open} onOpenChange={onOpenChange} labels={{ close: "Fechar", dismiss: "Fechar janela" }}>
      <CenterMorphModalContent ariaLabel={title} className={cn("max-h-[85vh] w-[min(94vw,34rem)] overflow-y-auto p-6", className)}>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        <div className="mt-5">{children}</div>
      </CenterMorphModalContent>
    </CenterMorphModal>
  );
}
