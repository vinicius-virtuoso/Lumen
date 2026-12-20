"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { createGroup, deleteGroup, renameGroup } from "@/app/actions/admin";
import { toast } from "@/components/motion/animated-toast-stack";
import { Button } from "@/components/motion/button/base";
import { Input } from "@/components/motion/input";
import { ActionForm } from "./action-form";
import { ConfirmDialog } from "./confirm-dialog";
import { Dialog } from "./dialog";
import { mutedClass } from "./ui";

export type GroupRow = { id: string; name: string; members: number };

/** Create, rename and delete groups. Who belongs to a group is managed from each person's drawer. */
export function GroupsDialog({ open, onOpenChange, groups }: { open: boolean; onOpenChange: (open: boolean) => void; groups: GroupRow[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [removing, setRemoving] = useState<GroupRow | null>(null);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange} title="Grupos" description="Libere um relatório para o grupo inteiro. O acesso de cada pessoa soma o dos grupos e o individual.">
        <ActionForm action={createGroup} className="flex items-end gap-3">
          <Input label="Novo grupo" name="name" required className="flex-1" />
          <Button type="submit" size="md">
            Criar
          </Button>
        </ActionForm>

        <div className="mt-6">
          {groups.length === 0 ? (
            <p className={mutedClass}>Nenhum grupo ainda.</p>
          ) : (
            <ul className="divide-y divide-border/60">
              {groups.map((group) => (
                <li key={group.id} className="flex items-center justify-between gap-3 py-2.5">
                  {editing === group.id ? (
                    <ActionForm action={renameGroup} resetOnSuccess={false} onSuccess={() => setEditing(null)} className="flex flex-1 items-end gap-2">
                      <input type="hidden" name="id" value={group.id} />
                      <Input label="Nome" name="name" defaultValue={group.name} required className="flex-1" />
                      <Button type="submit" size="sm">
                        Salvar
                      </Button>
                      <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(null)}>
                        Cancelar
                      </Button>
                    </ActionForm>
                  ) : (
                    <>
                      <span className="text-sm">
                        {group.name} <span className="text-xs text-muted-foreground">{group.members === 1 ? "1 membro" : `${group.members} membros`}</span>
                      </span>
                      <span className="flex gap-1">
                        <Button type="button" variant="ghost" size="sm" aria-label={`Renomear ${group.name}`} onClick={() => setEditing(group.id)}>
                          <Pencil aria-hidden className="size-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="sm" aria-label={`Excluir ${group.name}`} className="text-destructive" onClick={() => setRemoving(group)}>
                          <Trash2 aria-hidden className="size-4" />
                        </Button>
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Dialog>

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(next) => !next && setRemoving(null)}
        title={`Excluir o grupo ${removing?.name ?? ""}?`}
        description="Os membros continuam existindo, mas perdem os acessos que vinham deste grupo."
        confirm="Excluir grupo"
        onConfirm={async () => {
          if (!removing) return;
          const data = new FormData();
          data.set("id", removing.id);
          const result = await deleteGroup(data);
          if (result.ok) toast.success(result.message);
          else toast.error("Não foi possível concluir", { description: result.error });
        }}
      />
    </>
  );
}
