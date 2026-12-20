import type { Metadata } from "next";
import { addGroupMember, createGroup, deleteGroup, removeGroupMember, renameGroup } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { PageHeader, Panel, mutedClass } from "@/components/admin/ui";
import { Button } from "@/components/motion/button/base";
import { Input } from "@/components/motion/input";
import { FormSelect } from "@/components/ui/form-select";
import { apiFetch } from "@/lib/api";
import { requireRole } from "@/lib/guard";
import type { AdminUser, Group } from "@/lib/types";

export const metadata: Metadata = { title: "Grupos" };

export default async function GroupsPage() {
  await requireRole("ADMIN", "MANAGER");
  const [groups, users] = await Promise.all([apiFetch<Group[]>("/groups"), apiFetch<AdminUser[]>("/users")]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Grupos" description="Agrupe usuários e libere um relatório para o grupo inteiro. O acesso de cada pessoa soma o dos grupos e o individual." />

      <Panel title="Novo grupo">
        <ActionForm action={createGroup} className="flex flex-wrap items-end gap-3">
          <Input label="Nome" name="name" required className="w-72" />
          <Button type="submit" size="md">
            Criar grupo
          </Button>
        </ActionForm>
      </Panel>

      {groups.length === 0 && <p className={mutedClass}>Nenhum grupo ainda.</p>}

      {groups.map((group) => {
        const memberIds = new Set(group.members.map((member) => member.id));
        const candidates = users.filter((user) => !memberIds.has(user.id)).map((user) => ({ value: user.id, label: user.name }));

        return (
          <Panel key={group.id} title={group.name}>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <ActionForm action={renameGroup} resetOnSuccess={false} className="flex items-end gap-3">
                <input type="hidden" name="id" value={group.id} />
                <Input label="Renomear" name="name" defaultValue={group.name} required className="w-64" />
                <Button type="submit" variant="outline" size="md">
                  Salvar
                </Button>
              </ActionForm>
              <ConfirmForm
                action={deleteGroup}
                fields={{ id: group.id }}
                trigger="Excluir grupo"
                title={`Excluir o grupo ${group.name}?`}
                description="Os membros continuam existindo, mas perdem os acessos que vinham deste grupo."
                confirm="Excluir grupo"
              />
            </div>

            <h3 className="mt-8 mb-2 text-sm font-medium text-muted-foreground">Membros ({group.members.length})</h3>
            {group.members.length === 0 ? (
              <p className={mutedClass}>Nenhum membro.</p>
            ) : (
              <ul className="divide-y divide-border/60">
                {group.members.map((member) => (
                  <li key={member.id} className="flex items-center justify-between gap-3 py-3">
                    <span>
                      {member.name} <span className="text-sm text-muted-foreground">{member.email}</span>
                    </span>
                    <ActionForm action={removeGroupMember} resetOnSuccess={false}>
                      <input type="hidden" name="groupId" value={group.id} />
                      <input type="hidden" name="userId" value={member.id} />
                      <Button type="submit" variant="outline" size="sm">
                        Remover
                      </Button>
                    </ActionForm>
                  </li>
                ))}
              </ul>
            )}

            {candidates.length > 0 && (
              <ActionForm action={addGroupMember} className="mt-5 flex flex-wrap items-end gap-3 border-t border-border pt-5">
                <input type="hidden" name="groupId" value={group.id} />
                <FormSelect label="Adicionar membro" name="userId" placeholder="Escolha um usuário" options={candidates} className="w-72" />
                <Button type="submit" variant="outline" size="md">
                  Adicionar
                </Button>
              </ActionForm>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
