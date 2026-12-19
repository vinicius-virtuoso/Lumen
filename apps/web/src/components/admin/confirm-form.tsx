"use client";

import type { ActionResult } from "@/app/actions/admin";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
} from "@/components/glass";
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

/** A destructive action behind a glass dialog: nothing is sent until the visitor confirms. */
export function ConfirmForm({ action, fields, trigger, title, description, confirm }: Props) {
  return (
    <GlassDialog>
      <GlassDialogTrigger material="tinted" size="md" className="bg-surface-raised text-ember">
        {trigger}
      </GlassDialogTrigger>
      <GlassDialogContent>
        <GlassDialogTitle>{title}</GlassDialogTitle>
        <GlassDialogDescription>{description}</GlassDialogDescription>
        <ActionForm action={action} resetOnSuccess={false}>
          {Object.entries(fields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <GlassDialogFooter>
            <GlassDialogClose type="button">Cancelar</GlassDialogClose>
            <GlassDialogClose type="submit" variant="destructive">
              {confirm}
            </GlassDialogClose>
          </GlassDialogFooter>
        </ActionForm>
      </GlassDialogContent>
    </GlassDialog>
  );
}
