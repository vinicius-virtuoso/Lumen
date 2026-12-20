import { describe, expect, it } from "vitest";
import { describeAudit } from "./audit-labels";

const entry = (over: Partial<Parameters<typeof describeAudit>[0]>) => ({ action: "x", targetType: null, targetId: null, metadata: null, names: {}, ...over });

describe("describeAudit", () => {
  it("names the report and the group instead of showing their ids", () => {
    const text = describeAudit(
      entry({ action: "permission.group_granted", targetType: "report", targetId: "11111111-aaaa", names: { target: "Pipeline de vendas", group: "Comercial" }, metadata: { groupId: "22222222-bbbb" } }),
    );
    expect(text).toBe("Relatório Pipeline de vendas · Grupo Comercial");
    expect(text).not.toMatch(/1111|2222/);
  });

  it("names the person added to a group", () => {
    const text = describeAudit(entry({ action: "group.member_added", targetType: "group", targetId: "g1", names: { target: "Comercial", user: "Bia Souza" }, metadata: { userId: "u1" } }));
    expect(text).toBe("Grupo Comercial · Usuário Bia Souza");
  });

  it("falls back to a short id when the item is gone and no name was stored", () => {
    const text = describeAudit(entry({ targetType: "report", targetId: "9f8e7d6c-1111-2222-3333-444455556666" }));
    expect(text).toBe("Relatório #9f8e7d6c");
  });

  it("says what changed in plain words, with the previous name when there is one", () => {
    expect(describeAudit(entry({ action: "group.renamed", targetType: "group", names: { target: "Vendas" }, metadata: { name: "Vendas", previousName: "Comercial" } }))).toBe("Grupo Vendas · antes: Comercial");
    expect(describeAudit(entry({ action: "report.updated", targetType: "report", names: { target: "Fluxo" }, metadata: { changes: { isActive: false } } }))).toBe("Relatório Fluxo · ativo: não");
    expect(describeAudit(entry({ action: "user.updated", targetType: "user", names: { target: "Caio" }, metadata: { changes: { role: "MANAGER" }, previousRole: "USER" } }))).toBe("Usuário Caio · perfil: Gestor (antes: Usuário)");
  });

  it("shows the e-mail of a created user", () => {
    expect(describeAudit(entry({ action: "user.created", targetType: "user", names: { target: "Dani" }, metadata: { email: "dani@example.com", role: "USER" } }))).toBe("Usuário Dani · dani@example.com · perfil: Usuário");
  });
});
