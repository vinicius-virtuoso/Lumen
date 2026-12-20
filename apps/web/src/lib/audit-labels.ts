const LABELS: Record<string, string> = {
  "user.created": "Usuário criado",
  "user.updated": "Usuário atualizado",
  "user.deleted": "Usuário excluído",
  "group.created": "Grupo criado",
  "group.renamed": "Grupo renomeado",
  "group.deleted": "Grupo excluído",
  "group.member_added": "Membro adicionado ao grupo",
  "group.member_removed": "Membro removido do grupo",
  "report.created": "Relatório criado",
  "report.updated": "Relatório atualizado",
  "permission.group_granted": "Permissão concedida a grupo",
  "permission.group_revoked": "Permissão removida de grupo",
  "permission.user_granted": "Permissão concedida a usuário",
  "permission.user_revoked": "Permissão removida de usuário",
};

/** A readable name for an audit action; an action without a label shows as it is stored. */
export const auditLabel = (action: string) => LABELS[action] ?? action;

export type AuditView = {
  action: string;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown> | null;
  names: { target?: string; user?: string; group?: string };
};

const NOUN: Record<string, string> = { report: "Relatório", group: "Grupo", user: "Usuário" };
const ROLE: Record<string, string> = { ADMIN: "Administrador", MANAGER: "Gestor", USER: "Usuário" };
const FIELD: Record<string, string> = { name: "nome", description: "descrição", isActive: "ativo", role: "perfil", email: "e-mail" };

const short = (id: string | null) => (id ? `#${id.slice(0, 8)}` : "");
const role = (value: unknown) => ROLE[String(value)] ?? String(value);
const value = (key: string, raw: unknown) => (key === "isActive" ? (raw ? "sim" : "não") : key === "role" ? role(raw) : String(raw));

/** One readable line about what an entry is about: names, never raw ids (a short id only when no name is known). */
export function describeAudit({ action, targetType, targetId, metadata, names }: AuditView): string {
  const parts: string[] = [];
  if (targetType && NOUN[targetType]) parts.push(`${NOUN[targetType]} ${names.target ?? short(targetId)}`);

  const meta = metadata ?? {};
  if (typeof meta.userId === "string" && targetType !== "user") parts.push(`Usuário ${names.user ?? short(meta.userId)}`);
  if (typeof meta.groupId === "string" && targetType !== "group") parts.push(`Grupo ${names.group ?? short(meta.groupId)}`);

  if (typeof meta.previousName === "string") parts.push(`antes: ${meta.previousName}`);
  if (action === "user.created") {
    if (typeof meta.email === "string") parts.push(meta.email);
    if (meta.role) parts.push(`perfil: ${role(meta.role)}`);
  }
  const changes = meta.changes && typeof meta.changes === "object" ? Object.entries(meta.changes as Record<string, unknown>) : [];
  for (const [key, raw] of changes) {
    const before = key === "role" && meta.previousRole ? ` (antes: ${role(meta.previousRole)})` : "";
    parts.push(`${FIELD[key] ?? key}: ${value(key, raw)}${before}`);
  }
  return parts.join(" · ");
}
