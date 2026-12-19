import type { Metadata } from "next";
import { addGroupMember, createGroup, deleteGroup, removeGroupMember, renameGroup } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { PageHeader, Panel, labelClass, mutedClass } from "@/components/admin/ui";
import { GlassButton, GlassInput, GlassSelect } from "@/components/glass";
import { apiFetch } from "@/lib/api";
import { requireRole } from "@/lib/guard";
import type { AdminUser, Group } from "@/lib/types";

export const metadata: Metadata = { title: "Grupos" };

export default async function GroupsPage() {
  await requireRole("ADMIN", "MANAGER");
  const [groups, users] = await Promise.all([apiFetch<Group[]>("/groups"), apiFetch<AdminUser[]>("/users")]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title="Grupos" description="Agrupe usuários e libere um relatório para o grupo inteiro. O acesso de cada pessoa soma o dos grupos e o individual." />

      <Panel title="Novo grupo">
        <ActionForm action={createGroup} className="flex flex-wrap items-end gap-3">
          <div className="w-72">
            <label htmlFor="new-group" className={labelClass}>
              Nome
            </label>
            <GlassInput id="new-group" name="name" size="lg" required clearable={false} className="w-full" />
          </div>
          <GlassButton type="submit" size="lg" material="tinted" className="bg-amber text-black">
            Criar grupo
          </GlassButton>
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
                <div className="w-64">
                  <label htmlFor={`rename-${group.id}`} className={labelClass}>
                    Renomear
                  </label>
                  <GlassInput id={`rename-${group.id}`} name="name" size="lg" defaultValue={group.name} required clearable={false} className="w-full" />
                </div>
                <GlassButton type="submit" size="lg">
                  Salvar
                </GlassButton>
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

            <h3 className="mt-6 mb-2 text-sm font-medium text-muted">Membros ({group.members.length})</h3>
            {group.members.length === 0 ? (
              <p className={mutedClass}>Nenhum membro.</p>
            ) : (
              <ul className="divide-y divide-border/60">
                {group.members.map((member) => (
                  <li key={member.id} className="flex items-center justify-between gap-3 py-2">
                    <span>
                      {member.name} <span className="text-sm text-muted">{member.email}</span>
                    </span>
                    <ActionForm action={removeGroupMember} resetOnSuccess={false}>
                      <input type="hidden" name="groupId" value={group.id} />
                      <input type="hidden" name="userId" value={member.id} />
                      <GlassButton type="submit" size="md">
                        Remover
                      </GlassButton>
                    </ActionForm>
                  </li>
                ))}
              </ul>
            )}

            {candidates.length > 0 && (
              <ActionForm action={addGroupMember} className="mt-4 flex flex-wrap items-end gap-3">
                <input type="hidden" name="groupId" value={group.id} />
                <GlassSelect label="Adicionar membro" name="userId" placeholder="Escolha um usuário" options={candidates} className="w-72" />
                <GlassButton type="submit" size="lg">
                  Adicionar
                </GlassButton>
              </ActionForm>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
