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
