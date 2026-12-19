import type { Metadata } from "next";
import { createUser, deleteUser, updateUserRole } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { PageHeader, Panel, labelClass, tableClass, tdClass, thClass } from "@/components/admin/ui";
import { GlassButton, GlassInput, GlassSelect } from "@/components/glass";
import { apiFetch } from "@/lib/api";
import { requireRole } from "@/lib/guard";
import type { AdminUser } from "@/lib/types";

export const metadata: Metadata = { title: "Usuários" };

const ROLE_OPTIONS = [
  { value: "USER", label: "Usuário" },
  { value: "MANAGER", label: "Gestor" },
  { value: "ADMIN", label: "Administrador" },
];

export default async function UsersPage() {
  await requireRole("ADMIN");
  const users = await apiFetch<AdminUser[]>("/users");

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title="Usuários" description="Só administradores gerenciam contas. O último administrador não pode ser removido nem rebaixado." />

      <Panel title="Novo usuário">
        <ActionForm action={createUser} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="new-name" className={labelClass}>
              Nome
            </label>
            <GlassInput id="new-name" name="name" size="lg" required clearable={false} className="w-full" />
          </div>
          <div>
            <label htmlFor="new-email" className={labelClass}>
              E-mail
            </label>
            <GlassInput id="new-email" name="email" type="email" size="lg" required clearable={false} className="w-full" />
          </div>
          <div>
            <label htmlFor="new-password" className={labelClass}>
              Senha (mínimo de 12 caracteres)
            </label>
            <GlassInput id="new-password" name="password" type="password" size="lg" required minLength={12} autoComplete="new-password" clearable={false} className="w-full" />
          </div>
          <GlassSelect label="Perfil" name="role" defaultValue="USER" options={ROLE_OPTIONS} className="w-full" />
          <div className="sm:col-span-2">
            <GlassButton type="submit" size="lg" material="tinted" className="bg-amber text-black">
              Criar usuário
            </GlassButton>
          </div>
        </ActionForm>
      </Panel>

      <Panel title="Contas">
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead>
              <tr>
                <th className={thClass}>Nome</th>
                <th className={thClass}>E-mail</th>
                <th className={thClass}>Perfil</th>
                <th className={thClass} />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td className={tdClass}>{user.name}</td>
                  <td className={`${tdClass} text-muted`}>{user.email}</td>
                  <td className={tdClass}>
                    <ActionForm action={updateUserRole} resetOnSuccess={false} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={user.id} />
                      <GlassSelect label={`Perfil de ${user.name}`} name="role" defaultValue={user.role} options={ROLE_OPTIONS} className="w-44" />
                      <GlassButton type="submit" size="lg">
                        Salvar
                      </GlassButton>
                    </ActionForm>
                  </td>
                  <td className={`${tdClass} text-right`}>
                    <ConfirmForm
                      action={deleteUser}
                      fields={{ id: user.id }}
                      trigger="Excluir"
                      title={`Excluir ${user.name}?`}
                      description="A conta e as liberações individuais dela são removidas. Isso não pode ser desfeito."
                      confirm="Excluir usuário"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
