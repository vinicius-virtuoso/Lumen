import type { Metadata } from "next";
import { createUser, deleteUser, updateUserRole } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmForm } from "@/components/admin/confirm-form";
import { PageHeader, Panel, mutedClass, tableClass, tdClass, thClass } from "@/components/admin/ui";
import { Button } from "@/components/motion/button/base";
import { Input } from "@/components/motion/input";
import { FormSelect } from "@/components/ui/form-select";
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
    <div className="flex flex-col gap-8">
      <PageHeader title="Usuários" description="Só administradores gerenciam contas. O último administrador não pode ser removido nem rebaixado." />

      <Panel title="Novo usuário">
        <ActionForm action={createUser} className="grid gap-4 sm:grid-cols-2">
          <Input label="Nome" name="name" required />
          <Input label="E-mail" name="email" type="email" required />
          <Input label="Senha (mínimo de 12 caracteres)" name="password" type="password" required minLength={12} autoComplete="new-password" />
          <FormSelect label="Perfil" name="role" defaultValue="USER" options={ROLE_OPTIONS} />
          <div className="sm:col-span-2">
            <Button type="submit" size="md">
              Criar usuário
            </Button>
          </div>
        </ActionForm>
      </Panel>

      <Panel title="Contas">
        {/* No horizontal scroll wrapper here: it would clip the open role menu. */}
        <table className={tableClass}>
          <thead>
            <tr>
              <th className={thClass}>Usuário</th>
              <th className={thClass}>Perfil</th>
              <th className={thClass}>
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td className={tdClass}>
                  <p className="font-medium">{user.name}</p>
                  <p className={mutedClass}>{user.email}</p>
                </td>
                <td className={tdClass}>
                  <ActionForm action={updateUserRole} resetOnSuccess={false} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={user.id} />
                    <FormSelect label={`Perfil de ${user.name}`} hideLabel name="role" defaultValue={user.role} options={ROLE_OPTIONS} className="w-44" />
                    <Button type="submit" variant="outline" size="sm">
                      Salvar
                    </Button>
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
      </Panel>
    </div>
  );
}
