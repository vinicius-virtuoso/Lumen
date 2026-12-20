import { sql } from "drizzle-orm";
import { Role } from "@lumen/shared";
import { hashPassword } from "../auth/password";
import { Db } from "./db.module";
import { firstRunAt } from "../refresh/schedule";
import {
  groupMembers,
  groups,
  refreshSchedules,
  reportGroupPermissions,
  reportUserPermissions,
  reports,
  users,
} from "./schema";

/** Shared, public password of the seeded test accounts. They exist only in the demo and in local development. */
export const DEMO_PASSWORD = "lumen-demo";

export const DEMO_ACCOUNTS: Record<Role, { name: string; email: string }> = {
  ADMIN: { name: "Demo Administrador", email: "demo.admin@lumen.demo" },
  MANAGER: { name: "Demo Gestor", email: "demo.gestor@lumen.demo" },
  USER: { name: "Demo Usuário", email: "demo.usuario@lumen.demo" },
};

/** `key` links a report to the built-in sample of the demo provider. */
export const DEMO_REPORTS = [
  { key: "sales-pipeline", name: "Pipeline de vendas", description: "Oportunidades por etapa e receita prevista.", group: "Comercial" },
  { key: "cash-flow", name: "Fluxo de caixa", description: "Entradas, saídas e saldo mensal.", group: "Financeiro" },
  { key: "inventory", name: "Estoque e logística", description: "Itens em estoque e prazo de entrega.", group: "Operações" },
  { key: "customer-satisfaction", name: "Satisfação do cliente", description: "Nota média e volume de avaliações.", group: null },
] as const;

const DEMO_GROUPS = ["Comercial", "Financeiro", "Operações"] as const;

/** A database or a transaction: all the seed needs is select and insert. */
type Queryable = Pick<Db, "select" | "insert">;

const DEMO_SCHEDULES = [
  { key: "sales-pipeline", frequency: "daily", hour: 6, weekday: null },
  { key: "cash-flow", frequency: "weekly", hour: 3, weekday: 1 }, // 03:00 UTC on Monday = 00:00 in Brasília
] as const;

export async function seedDemoData(db: Queryable): Promise<void> {
  const userIds = {} as Record<Role, string>;
  for (const role of Object.keys(DEMO_ACCOUNTS) as Role[]) {
    const { name, email } = DEMO_ACCOUNTS[role];
    const [existing] = await db.select({ id: users.id }).from(users).where(sql`lower(${users.email}) = ${email}`);
    if (existing) {
      userIds[role] = existing.id;
      continue;
    }
    const passwordHash = await hashPassword(DEMO_PASSWORD);
    const [created] = await db.insert(users).values({ name, email, passwordHash, role }).returning({ id: users.id });
    userIds[role] = created.id;
  }

  const groupIds = new Map<string, string>();
  for (const name of DEMO_GROUPS) {
    const [existing] = await db.select({ id: groups.id }).from(groups).where(sql`${groups.name} = ${name}`);
    if (existing) groupIds.set(name, existing.id);
    else groupIds.set(name, (await db.insert(groups).values({ name }).returning({ id: groups.id }))[0].id);
  }

  const reportIds = new Map<string, string>();
  for (const def of DEMO_REPORTS) {
    const [existing] = await db.select({ id: reports.id }).from(reports).where(sql`${reports.externalRef} = ${def.key}`);
    if (existing) reportIds.set(def.key, existing.id);
    else {
      const [created] = await db
        .insert(reports)
        .values({ name: def.name, description: def.description, externalRef: def.key })
        .returning({ id: reports.id });
      reportIds.set(def.key, created.id);
    }
  }

  const memberships = [
    { groupId: groupIds.get("Comercial")!, userId: userIds.USER },
    { groupId: groupIds.get("Comercial")!, userId: userIds.MANAGER },
    { groupId: groupIds.get("Financeiro")!, userId: userIds.MANAGER },
  ];
  await db.insert(groupMembers).values(memberships).onConflictDoNothing();

  const groupGrants = DEMO_REPORTS.filter((r) => r.group).map((r) => ({
    reportId: reportIds.get(r.key)!,
    groupId: groupIds.get(r.group!)!,
    grantedBy: userIds.ADMIN,
  }));
  await db.insert(reportGroupPermissions).values(groupGrants).onConflictDoNothing();

  await db
    .insert(reportUserPermissions)
    .values({ reportId: reportIds.get("customer-satisfaction")!, userId: userIds.USER, grantedBy: userIds.ADMIN })
    .onConflictDoNothing();

  await db
    .insert(refreshSchedules)
    .values(
      DEMO_SCHEDULES.map((s) => ({
        reportId: reportIds.get(s.key)!,
        frequency: s.frequency,
        hour: s.hour,
        weekday: s.weekday,
        nextRunAt: firstRunAt(new Date(), { frequency: s.frequency, hour: s.hour, minute: 0, interval: 1, weekday: s.weekday }),
      })),
    )
    .onConflictDoNothing();
}
