"use client";

import { Plus, Search, UsersRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { addGroupMember, createUser, deleteUser, grantPermission, removeGroupMember, revokePermission } from "@/app/actions/admin";
import { Button } from "@/components/motion/button/base";
import { CenterMorphModal, CenterMorphModalClose, CenterMorphModalContent, CenterMorphModalTrigger } from "@/components/motion/center-morph-modal";
import { Input } from "@/components/motion/input";
import { FormSelect, type FormSelectOption } from "@/components/ui/form-select";
import { initials } from "@/lib/format";
import { tintFor } from "@/lib/tints";
import { cn } from "@/lib/utils";
import { ActionForm } from "./action-form";
import { ActionsMenu } from "./actions-menu";
import { BulkBar, RowCheck, runBulk } from "./bulk";
import { ConfirmDialog } from "./confirm-dialog";
import { GroupsDialog, type GroupRow } from "./groups-dialog";
import { ConfirmForm } from "./confirm-form";
import { RoleForm } from "./role-form";
import { mutedClass, pillClass, tableClass, tdClass, thClass } from "./ui";

type Role = "ADMIN" | "MANAGER" | "USER";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  groups: Array<{ id: string; name: string }>;
  /** ADMIN and MANAGER see every report; for a USER this lists each report and where the access comes from. */
  seesAll: boolean;
  access: Array<{ id: string; name: string; via: string[] }>;
};

type Props = { users: UserRow[]; allGroups: GroupRow[]; allReports: Array<{ id: string; name: string }>; roleOptions: FormSelectOption[]; totalReports: number };

const ROLE_LABEL: Record<Role, string> = { ADMIN: "Administrador", MANAGER: "Gestor", USER: "Usuário" };
const ROLE_STYLE: Record<Role, string> = {
  ADMIN: "bg-tint-ice text-tint-ice-ink",
  MANAGER: "bg-tint-sand text-tint-sand-ink",
  USER: "bg-muted text-muted-foreground",
};

const chipClass = (name: string) => cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", tintFor(name).bg, tintFor(name).ink);

const RoleBadge = ({ role }: { role: Role }) => <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", ROLE_STYLE[role])}>{ROLE_LABEL[role]}</span>;

const Avatar = ({ name, size = "size-9" }: { name: string; size?: string }) => (
  <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full bg-tint-ice text-tint-ice-ink text-xs font-semibold", size)}>
    {initials(name)}
  </span>
);

function NewUser({ roleOptions }: { roleOptions: FormSelectOption[] }) {
  const [open, setOpen] = useState(false);
  return (
    <CenterMorphModal open={open} onOpenChange={setOpen} labels={{ close: "Fechar", dismiss: "Fechar janela" }}>
      <CenterMorphModalTrigger>
        <Button type="button" size="md">
          <Plus aria-hidden className="size-4" />
          Novo usuário
        </Button>
      </CenterMorphModalTrigger>
      <CenterMorphModalContent ariaLabel="Novo usuário" className="w-[min(92vw,28rem)] p-6">
        <h2 className="text-lg font-semibold tracking-tight">Novo usuário</h2>
        <ActionForm action={createUser} onSuccess={() => setOpen(false)} className="mt-5 flex flex-col gap-4">
          <Input label="Nome" name="name" required />
          <Input label="E-mail" name="email" type="email" required />
          <Input label="Senha (mínimo de 12 caracteres)" name="password" type="password" required minLength={12} autoComplete="new-password" />
          <FormSelect label="Perfil" name="role" defaultValue="USER" options={roleOptions} />
          <div className="mt-2 flex justify-end gap-3">
            <CenterMorphModalClose>
              <Button type="button" variant="outline" size="md">
                Cancelar
              </Button>
            </CenterMorphModalClose>
            <Button type="submit" size="md">
              Criar usuário
            </Button>
          </div>
        </ActionForm>
      </CenterMorphModalContent>
    </CenterMorphModal>
  );
}

function Drawer({ user, allGroups, allReports, roleOptions, totalReports, onClose }: { user: UserRow; allGroups: Props["allGroups"]; allReports: Props["allReports"]; roleOptions: FormSelectOption[]; totalReports: number; onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeButton.current?.focus();
    // A confirmation dialog opened from here owns Escape until it closes.
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && !document.querySelector('[aria-modal="true"]') && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const memberOf = new Set(user.groups.map((group) => group.id));
  const groupOptions = allGroups.filter((group) => !memberOf.has(group.id)).map((group) => ({ value: group.id, label: group.name }));

  const canSee = new Set(user.access.map((report) => report.id));
  const reportOptions = allReports.filter((report) => !canSee.has(report.id)).map((report) => ({ value: report.id, label: report.name }));

  return (
    <>
      <button type="button" aria-label="Fechar detalhes" tabIndex={-1} onClick={onClose} className="fixed inset-0 z-30 cursor-default bg-black/25" />
      <aside role="dialog" aria-label={`Detalhes de ${user.name}`} className="fixed inset-y-0 right-0 z-40 flex w-[min(28rem,100vw)] flex-col gap-6 overflow-y-auto border-l border-border bg-card p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <Avatar name={user.name} size="size-12" />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold tracking-tight">{user.name}</h2>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
          <button ref={closeButton} type="button" onClick={onClose} aria-label="Fechar" className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
            <X aria-hidden className="size-4" />
          </button>
        </div>

        <section aria-labelledby="drawer-role">
          <h3 id="drawer-role" className="mb-2 text-sm font-medium">
            Perfil
          </h3>
          <RoleForm id={user.id} name={user.name} role={user.role} options={roleOptions} />
        </section>

        <section aria-labelledby="drawer-groups">
          <h3 id="drawer-groups" className="mb-2 text-sm font-medium">
            Grupos
          </h3>
          {user.groups.length === 0 ? (
            <p className={mutedClass}>Não está em nenhum grupo.</p>
          ) : (
            <ul className="divide-y divide-border/60">
              {user.groups.map((group) => (
                <li key={group.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-sm">{group.name}</span>
                  <ActionForm action={removeGroupMember} resetOnSuccess={false}>
                    <input type="hidden" name="groupId" value={group.id} />
                    <input type="hidden" name="userId" value={user.id} />
                    <Button type="submit" variant="outline" size="sm">
                      Remover
                    </Button>
                  </ActionForm>
                </li>
              ))}
            </ul>
          )}
          {groupOptions.length > 0 && (
            <ActionForm action={addGroupMember} className="mt-3 flex items-end gap-3">
              <input type="hidden" name="userId" value={user.id} />
              <FormSelect label="Adicionar a um grupo" name="groupId" options={groupOptions} className="flex-1" />
              <Button type="submit" size="md">
                Adicionar
              </Button>
            </ActionForm>
          )}
        </section>

        <section aria-labelledby="drawer-access">
          <h3 id="drawer-access" className="mb-2 text-sm font-medium">
            Relatórios que vê
          </h3>
          {user.seesAll ? (
            <p className={mutedClass}>Todos ({totalReports}), pelo perfil de {ROLE_LABEL[user.role].toLowerCase()}.</p>
          ) : user.access.length === 0 ? (
            <p className={mutedClass}>Nenhum ainda. Libere por grupo ou escolha um relatório abaixo.</p>
          ) : (
            <ul className="divide-y divide-border/60">
              {user.access.map((report) => (
                <li key={report.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    {report.name}
                    <span className="block text-xs text-muted-foreground">{report.via.join(" · ")}</span>
                  </span>
                  {report.via.includes("individual") && (
                    <ActionForm action={revokePermission} resetOnSuccess={false}>
                      <input type="hidden" name="reportId" value={report.id} />
                      <input type="hidden" name="targetType" value="user" />
                      <input type="hidden" name="targetId" value={user.id} />
                      <Button type="submit" variant="outline" size="sm" aria-label={`Remover acesso individual a ${report.name}`}>
                        Remover
                      </Button>
                    </ActionForm>
                  )}
                </li>
              ))}
            </ul>
          )}
          {!user.seesAll && reportOptions.length > 0 && (
            <ActionForm action={grantPermission} className="mt-3 flex items-end gap-3">
              <input type="hidden" name="targetType" value="user" />
              <input type="hidden" name="targetId" value={user.id} />
              <FormSelect label="Liberar um relatório só para ele" name="reportId" options={reportOptions} className="flex-1" />
              <Button type="submit" size="md">
                Liberar
              </Button>
            </ActionForm>
          )}
        </section>

        <div className="mt-auto border-t border-border pt-5">
          <ConfirmForm
            action={deleteUser}
            fields={{ id: user.id }}
            trigger="Excluir usuário"
            title={`Excluir ${user.name}?`}
            description="A conta e as liberações individuais dela são removidas. Isso não pode ser desfeito."
            confirm="Excluir usuário"
          />
        </div>
      </aside>
    </>
  );
}

export function UsersManager({ users, allGroups, allReports, roleOptions, totalReports }: Props) {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<"ALL" | Role>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  // Which accounts a delete confirmation is about: one row, or the whole selection.
  const [removing, setRemoving] = useState<UserRow[] | null>(null);
  const rowButtons = useRef(new Map<string, HTMLButtonElement>());

  const selected = users.find((user) => user.id === selectedId) ?? null;
  const shown = users.filter((user) => {
    if (role !== "ALL" && user.role !== role) return false;
    const needle = query.trim().toLowerCase();
    return !needle || user.name.toLowerCase().includes(needle) || user.email.toLowerCase().includes(needle);
  });

  const chosen = shown.filter((user) => checked.has(user.id));
  const allChecked = shown.length > 0 && shown.every((user) => checked.has(user.id));
  const toggle = (id: string, on: boolean) => setChecked((prev) => new Set(on ? [...prev, id] : [...prev].filter((value) => value !== id)));

  const close = () => {
    const id = selectedId;
    setSelectedId(null);
    if (id) rowButtons.current.get(id)?.focus();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative">
            <span className="sr-only">Buscar usuário</span>
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nome ou e-mail…" className="h-9 w-64 rounded-lg border border-border bg-card pr-3 pl-9 text-sm outline-none focus-visible:border-primary" />
          </label>
          <div role="group" aria-label="Perfil" className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5">
            {([["ALL", "Todos"], ["ADMIN", "Admin"], ["MANAGER", "Gestor"], ["USER", "Usuário"]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={role === value} onClick={() => setRole(value)} className={cn("rounded-md px-3 py-1.5 text-sm font-medium transition-colors", role === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-3">
          <Button type="button" variant="outline" size="md" onClick={() => setGroupsOpen(true)}>
            <UsersRound aria-hidden className="size-4" />
            Grupos
          </Button>
          <NewUser roleOptions={roleOptions} />
        </div>
      </div>

      <BulkBar count={chosen.length} onClear={() => setChecked(new Set())} actions={[{ label: "Excluir", danger: true, run: async () => setRemoving(chosen) }]} />

      <section aria-label="Contas" className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
        {shown.length === 0 ? (
          <p className={mutedClass}>Nenhum usuário encontrado.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={cn(thClass, "w-10")}>
                    <RowCheck label="Selecionar todos" checked={allChecked} onChange={(on) => setChecked(on ? new Set(shown.map((user) => user.id)) : new Set())} />
                  </th>
                  <th className={thClass}>Usuário</th>
                  <th className={thClass}>Perfil</th>
                  <th className={cn(thClass, "hidden sm:table-cell")}>Grupos</th>
                  <th className={cn(thClass, "hidden text-right sm:table-cell")}>Relatórios</th>
                  <th className={thClass}>
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((user) => (
                  <tr key={user.id} className={cn("hover:bg-muted/40", checked.has(user.id) && "bg-primary/5")}>
                    <td className={tdClass}>
                      <RowCheck label={`Selecionar ${user.name}`} checked={checked.has(user.id)} onChange={(on) => toggle(user.id, on)} />
                    </td>
                    <td className={tdClass}>
                      <button
                        ref={(node) => {
                          if (node) rowButtons.current.set(user.id, node);
                          else rowButtons.current.delete(user.id);
                        }}
                        type="button"
                        onClick={() => setSelectedId(user.id)}
                        aria-label={`Abrir detalhes de ${user.name}`}
                        className="flex w-full items-center gap-3 text-left"
                      >
                        <Avatar name={user.name} />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{user.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
                        </span>
                      </button>
                    </td>
                    <td className={tdClass}>
                      <RoleBadge role={user.role} />
                    </td>
                    <td className={cn(tdClass, "hidden sm:table-cell")}>
                      {user.groups.length === 0 ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {user.groups.slice(0, 2).map((group) => (
                            <span key={group.id} className={chipClass(group.name)}>
                              {group.name}
                            </span>
                          ))}
                          {user.groups.length > 2 && <span className={pillClass}>+{user.groups.length - 2}</span>}
                        </div>
                      )}
                    </td>
                    <td className={cn(tdClass, "hidden text-right tabular-nums text-muted-foreground sm:table-cell")}>{user.seesAll ? `Todos (${totalReports})` : user.access.length}</td>
                    <td className={cn(tdClass, "text-right")}>
                      <ActionsMenu
                        label={`Ações de ${user.name}`}
                        items={[
                          { label: "Gerenciar perfil e grupos", onSelect: () => setSelectedId(user.id) },
                          { label: "Excluir", danger: true, onSelect: () => setRemoving([user]) },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <GroupsDialog open={groupsOpen} onOpenChange={setGroupsOpen} groups={allGroups} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(next) => !next && setRemoving(null)}
        title={removing && removing.length === 1 ? `Excluir ${removing[0].name}?` : `Excluir ${removing?.length ?? 0} usuários?`}
        description="A conta e as liberações individuais são removidas. Isso não pode ser desfeito."
        confirm="Excluir"
        onConfirm={async () => {
          await runBulk(deleteUser, (removing ?? []).map((user) => ({ id: user.id })), "Usuários excluídos");
          setChecked(new Set());
        }}
      />

      {selected && <Drawer key={selected.id} user={selected} allGroups={allGroups} allReports={allReports} roleOptions={roleOptions} totalReports={totalReports} onClose={close} />}
    </div>
  );
}
