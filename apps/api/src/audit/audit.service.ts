import { Inject, Injectable } from "@nestjs/common";
import { desc, eq, inArray } from "drizzle-orm";
import { DB, Db } from "../db/db.module";
import { auditLog, groups, reports, users } from "../db/schema";

/** Readable names for the things an entry is about: what it targets, and the person or group it mentions. */
export type AuditNames = { target?: string; user?: string; group?: string };

export type AuditEntry = {
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  /** Names that can no longer be looked up when the entry is written, for example the item that was just deleted. */
  names?: AuditNames;
};

type Kind = "report" | "group" | "user";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isKind = (value: string): value is Kind => value === "report" || value === "group" || value === "user";
const text = (value: unknown) => (typeof value === "string" ? value : undefined);

@Injectable()
export class AuditService {
  constructor(@Inject(DB) private readonly db: Db) {}

  /**
   * The names are copied into the entry now: the log has no foreign keys on purpose (it must outlive the items),
   * so a later rename or delete would otherwise leave nothing readable but an id.
   */
  async record(entry: AuditEntry): Promise<void> {
    const { names: given, ...row } = entry;
    const metadata = row.metadata ?? {};
    const found = await this.lookup([
      ["target", isKind(row.targetType) ? row.targetType : null, row.targetId],
      ["user", "user", text(metadata.userId)],
      ["group", "group", text(metadata.groupId)],
    ]);
    const names = { ...found, ...given };
    const stored = Object.keys(names).length > 0 ? { ...metadata, names } : row.metadata ?? null;
    await this.db.insert(auditLog).values({ ...row, metadata: stored });
  }

  async list(limit = 200) {
    const rows = await this.db
      .select({
        id: auditLog.id,
        actorId: auditLog.actorId,
        actorName: users.name,
        action: auditLog.action,
        targetType: auditLog.targetType,
        targetId: auditLog.targetId,
        metadata: auditLog.metadata,
        createdAt: auditLog.createdAt,
      })
      .from(auditLog)
      .leftJoin(users, eq(users.id, auditLog.actorId))
      .orderBy(desc(auditLog.createdAt))
      .limit(limit);

    // Entries written before names were stored get today's name, if the item still exists.
    const current = await this.lookupMany(
      rows.flatMap((row) => {
        const stored = (row.metadata?.names ?? {}) as AuditNames;
        const metadata = row.metadata ?? {};
        return [
          stored.target ? null : ([row.id, "target", isKind(row.targetType) ? row.targetType : null, row.targetId] as const),
          stored.user ? null : ([row.id, "user", "user", text(metadata.userId)] as const),
          stored.group ? null : ([row.id, "group", "group", text(metadata.groupId)] as const),
        ].filter((item) => item !== null);
      }),
    );

    return rows.map(({ metadata, ...row }) => {
      const { names: stored, ...rest } = (metadata ?? {}) as Record<string, unknown> & { names?: AuditNames };
      return { ...row, metadata: metadata ? rest : null, names: { ...current.get(row.id), ...stored } as AuditNames };
    });
  }

  private async lookup(wanted: Array<[keyof AuditNames, Kind | null, string | undefined]>): Promise<AuditNames> {
    const found = await this.lookupMany(wanted.map(([slot, kind, id]) => ["one", slot, kind, id] as const));
    return found.get("one") ?? {};
  }

  /** Looks up each (owner, slot, kind, id) with one query per kind; an unknown, malformed or missing id gives no name. */
  private async lookupMany(items: ReadonlyArray<readonly [string, keyof AuditNames, Kind | null, string | undefined]>): Promise<Map<string, AuditNames>> {
    const ids: Record<Kind, Set<string>> = { report: new Set(), group: new Set(), user: new Set() };
    for (const [, , kind, id] of items) if (kind && id && UUID.test(id)) ids[kind].add(id);

    const names: Record<Kind, Map<string, string>> = { report: new Map(), group: new Map(), user: new Map() };
    const tables = { report: reports, group: groups, user: users } as const;
    for (const kind of ["report", "group", "user"] as const) {
      if (ids[kind].size === 0) continue;
      const table = tables[kind];
      const found = await this.db.select({ id: table.id, name: table.name }).from(table).where(inArray(table.id, [...ids[kind]]));
      for (const { id, name } of found) names[kind].set(id, name);
    }

    const result = new Map<string, AuditNames>();
    for (const [owner, slot, kind, id] of items) {
      const name = kind && id ? names[kind].get(id) : undefined;
      if (name) result.set(owner, { ...result.get(owner), [slot]: name });
    }
    return result;
  }
}
