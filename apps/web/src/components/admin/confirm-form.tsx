"use client";

import type { ActionResult } from "@/app/actions/admin";
import { Button } from "@/components/motion/button/base";
import {
  CenterMorphModal,
  CenterMorphModalClose,
  CenterMorphModalContent,
  CenterMorphModalTrigger,
} from "@/components/motion/center-morph-modal";
import { ActionForm } from "./action-form";

type Props = {
  action: (data: FormData) => Promise<ActionResult>;
  /** Hidden fields sent with the action (ids). */
  fields: Record<string, string>;
  trigger: string;
  title: string;
  description: string;
  confirm: string;
};

/** A destructive action behind a dialog: nothing is sent until the visitor confirms. */
export function ConfirmForm({ action, fields, trigger, title, description, confirm }: Props) {
  return (
    <CenterMorphModal labels={{ close: "Fechar", dismiss: "Fechar janela" }}>
      <CenterMorphModalTrigger>
        <Button type="button" variant="outline" size="sm" className="text-destructive">
          {trigger}
        </Button>
      </CenterMorphModalTrigger>
      <CenterMorphModalContent ariaLabel={title} className="w-[min(92vw,26rem)] p-6">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        <ActionForm action={action} resetOnSuccess={false} className="mt-6">
          {Object.entries(fields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <div className="flex justify-end gap-3">
            <CenterMorphModalClose>
              <Button type="button" variant="outline" size="md">
                Cancelar
              </Button>
            </CenterMorphModalClose>
            <CenterMorphModalClose>
              <Button type="submit" variant="destructive" size="md">
                {confirm}
              </Button>
            </CenterMorphModalClose>
          </div>
        </ActionForm>
      </CenterMorphModalContent>
    </CenterMorphModal>
  );
}
