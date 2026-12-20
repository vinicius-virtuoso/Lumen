import type { Role } from "@lumen/shared";

export type NavItem = { href: string; label: string };

/** The sidebar entries a role may see; the proxy and the API enforce the same rules. */
export function navFor(role: Role): NavItem[] {
  const items: NavItem[] = [{ href: "/reports", label: "Relatórios" }];
  if (role === "USER") return items;

  items.push({ href: "/admin/reports", label: "Gerenciar relatórios" });
  if (role === "ADMIN") items.push({ href: "/admin/users", label: "Usuários" });
  items.push({ href: "/admin/audit", label: "Auditoria" });
  return items;
}
