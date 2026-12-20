// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";


const apiFetch = vi.fn();
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return { ...actual, apiFetch: (...args: unknown[]) => apiFetch(...args) };
});
const getSession = vi.fn();
vi.mock("@/lib/session", () => ({ getSession: () => getSession() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
const actions = vi.hoisted(() => {
  const ok = () => vi.fn().mockResolvedValue({ ok: true, message: "ok" });
  return {
    createReport: ok(), updateReport: ok(), setReportActive: ok(), grantPermission: ok(), revokePermission: ok(),
    createGroup: ok(), renameGroup: ok(), deleteGroup: ok(), addGroupMember: ok(), removeGroupMember: ok(),
    createUser: ok(), updateUserRole: ok(), deleteUser: ok(),
    saveSchedule: ok(), clearSchedule: ok(), runRefresh: ok(),
  };
});
vi.mock("@/app/actions/admin", () => actions);

import AuditPage from "./audit/page";
import RefreshPage from "./refresh/page";
import ReportAdminPage from "./reports/[id]/page";
import UsersPage from "./users/page";

const session = (role: string) => ({ userId: "me", role, name: "Eu", email: "eu@example.com" });
const R = "11111111-1111-4111-8111-111111111111";

/** Answers each API path with the given body; anything else fails the test loudly. */
function api(routes: Record<string, unknown>) {
  apiFetch.mockImplementation(async (path: string) => {
    if (!(path in routes)) throw new Error(`unexpected API call: ${path}`);
    return routes[path];
  });
}

beforeEach(() => {
  apiFetch.mockReset();
  getSession.mockReset();
  actions.grantPermission.mockClear();
  actions.revokePermission.mockClear();
});

describe("users page", () => {
  it("is not reachable by MANAGER", async () => {
    getSession.mockResolvedValue(session("MANAGER"));

    await expect(UsersPage()).rejects.toThrow("NEXT_REDIRECT:/reports");
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("is not reachable by USER or without a session", async () => {
    getSession.mockResolvedValue(session("USER"));
    await expect(UsersPage()).rejects.toThrow("NEXT_REDIRECT:/reports");

    getSession.mockResolvedValue(null);
    await expect(UsersPage()).rejects.toThrow("NEXT_REDIRECT:/login");
  });

  it("lists the users for an ADMIN with their groups and how many reports they see", async () => {
    getSession.mockResolvedValue(session("ADMIN"));
    api({
      "/users": [{ id: "u1", name: "Ana Souza", email: "ana@example.com", role: "USER" }],
      "/groups": [{ id: "g1", name: "Comercial", members: [{ id: "u1", name: "Ana Souza", email: "ana@example.com" }] }],
      "/reports": [{ id: R, name: "Pipeline de vendas", description: null, isActive: true }],
      [`/reports/${R}/permissions`]: { groups: [{ id: "g1", name: "Comercial" }], users: [] },
    });

    render(await UsersPage());

    expect(screen.getByText("Ana Souza")).toBeInTheDocument();
    expect(screen.getByText("ana@example.com")).toBeInTheDocument();
    expect(screen.getByText("Comercial")).toBeInTheDocument();
  });

  it("opens a drawer that says where each access comes from", async () => {
    getSession.mockResolvedValue(session("ADMIN"));
    api({
      "/users": [{ id: "u1", name: "Ana Souza", email: "ana@example.com", role: "USER" }],
      "/groups": [{ id: "g1", name: "Comercial", members: [{ id: "u1", name: "Ana Souza", email: "ana@example.com" }] }],
      "/reports": [{ id: R, name: "Pipeline de vendas", description: null, isActive: true }],
      [`/reports/${R}/permissions`]: { groups: [{ id: "g1", name: "Comercial" }], users: [{ id: "u1", name: "Ana Souza", email: "ana@example.com" }] },
    });

    render(await UsersPage());
    await userEvent.click(screen.getByRole("button", { name: /abrir detalhes de ana souza/i }));

    const drawer = screen.getByRole("dialog", { name: /detalhes de ana souza/i });
    expect(within(drawer).getByText("Pipeline de vendas")).toBeInTheDocument();
    expect(within(drawer).getByText("Comercial · individual")).toBeInTheDocument();
  });
});

describe("report permissions panel", () => {
  const routes = () => ({
    [`/reports/${R}`]: { id: R, name: "Pipeline de vendas", description: null, isActive: true },
    [`/reports/${R}/permissions`]: { groups: [{ id: "g1", name: "Comercial" }], users: [{ id: "u1", name: "Ana Souza", email: "ana@example.com" }] },
    "/groups": [
      { id: "g1", name: "Comercial", members: [] },
      { id: "g2", name: "Financeiro", members: [] },
    ],
    "/users": [
      { id: "u1", name: "Ana Souza", email: "ana@example.com", role: "USER" },
      { id: "u2", name: "Bruno Lima", email: "bruno@example.com", role: "USER" },
      { id: "u3", name: "Carla Admin", email: "carla@example.com", role: "ADMIN" },
    ],
  });
  const open = async () => render(await ReportAdminPage({ params: Promise.resolve({ id: R }) }));

  beforeEach(() => {
    getSession.mockResolvedValue(session("MANAGER"));
    api(routes());
  });

  it("lists the groups and users that have access", async () => {
    await open();

    const groups = screen.getByRole("region", { name: /grupos com acesso/i });
    expect(within(groups).getByText("Comercial")).toBeInTheDocument();
    const people = screen.getByRole("region", { name: /usuários com acesso individual/i });
    expect(within(people).getByText("Ana Souza")).toBeInTheDocument();
  });

  it("offers to grant only the groups and users that do not have access yet, and never admins or managers", async () => {
    await open();

    const choices = async (regionName: RegExp) => {
      const panel = screen.getByRole("region", { name: regionName });
      await userEvent.click(within(panel).getByRole("button", { name: /escolha/i }));
      return within(panel).getAllByRole("option").map((option) => option.textContent);
    };
    expect(await choices(/grupos com acesso/i)).toEqual(["Financeiro"]);
    expect(await choices(/usuários com acesso individual/i)).toEqual(["Bruno Lima"]);
  });

  it("revokes a group with the report, target type and id in the form", async () => {
    await open();

    const row = screen.getByText("Comercial").closest("li")!;
    await userEvent.click(within(row).getByRole("button", { name: /remover/i }));

    const data = actions.revokePermission.mock.calls[0][0] as FormData;
    expect([data.get("reportId"), data.get("targetType"), data.get("targetId")]).toEqual([R, "group", "g1"]);
  });

  it("grants the selected group", async () => {
    await open();

    const panel = screen.getByRole("region", { name: /grupos com acesso/i });
    await userEvent.click(within(panel).getByRole("button", { name: /escolha/i }));
    await userEvent.click(within(panel).getByRole("option", { name: "Financeiro" }));
    await userEvent.click(within(panel).getByRole("button", { name: /liberar/i }));

    const data = actions.grantPermission.mock.calls[0][0] as FormData;
    expect([data.get("reportId"), data.get("targetType"), data.get("targetId")]).toEqual([R, "group", "g2"]);
  });

  it("explains that managers and admins see every report", async () => {
    await open();

    expect(screen.getByText(/gestores e administradores veem todos/i)).toBeInTheDocument();
  });

  it("shows not-found for an unknown report", async () => {
    apiFetch.mockImplementation(async () => {
      const { ApiError } = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
      throw new ApiError(404, "Report not found");
    });

    await expect(ReportAdminPage({ params: Promise.resolve({ id: R }) })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("refresh page", () => {
  beforeEach(() => {
    getSession.mockResolvedValue(session("MANAGER"));
    api({
      "/reports": [
        { id: R, name: "Pipeline de vendas", description: null, isActive: true },
        { id: "r2", name: "Fluxo de caixa", description: null, isActive: true },
      ],
      [`/reports/${R}/refresh`]: {
        schedule: { reportId: R, frequency: "daily", hour: 6, nextRunAt: "2026-12-20T06:00:00.000Z" },
        runs: [
          { id: "run1", startedAt: "2026-12-19T06:00:00.000Z", status: "succeeded", simulated: true, trigger: "scheduled", message: null },
          { id: "run2", startedAt: "2026-12-18T10:00:00.000Z", status: "failed", simulated: false, trigger: "manual", message: "dataset is busy" },
        ],
      },
      "/reports/r2/refresh": { schedule: null, runs: [] },
    });
  });

  it("shows each report's schedule in UTC, its run history and a 'simulado' label on simulated runs", async () => {
    render(await RefreshPage());

    const card = screen.getByRole("region", { name: "Pipeline de vendas" });
    expect(within(card).getByText(/diária às 06:00 utc/i)).toBeInTheDocument();
    const runs = within(card).getAllByRole("listitem");
    expect(runs).toHaveLength(2);
    expect(within(runs[0]).getByText(/simulado/i)).toBeInTheDocument();
    expect(within(runs[0]).getByText(/agendada/i)).toBeInTheDocument();
    expect(within(runs[1]).queryByText(/simulado/i)).not.toBeInTheDocument();
    expect(within(runs[1]).getByText(/dataset is busy/)).toBeInTheDocument();
  });

  it("says when a report has no schedule or runs yet, and still offers to run it now", async () => {
    render(await RefreshPage());

    const card = screen.getByRole("region", { name: "Fluxo de caixa" });
    expect(within(card).getByText(/sem agendamento/i)).toBeInTheDocument();
    expect(within(card).getByText(/nenhuma atualização ainda/i)).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: /atualizar agora/i })).toBeInTheDocument();
  });

  it("is closed to USER", async () => {
    getSession.mockResolvedValue(session("USER"));

    await expect(RefreshPage()).rejects.toThrow("NEXT_REDIRECT:/reports");
  });
});

describe("audit page", () => {
  const entry = (id: string, action: string, createdAt: string, actorName: string | null) => ({
    id, actorId: "a", actorName, action, targetType: "report", targetId: "r", metadata: null, createdAt,
  });

  it("lists entries newest first, in the order the API returns them", async () => {
    getSession.mockResolvedValue(session("ADMIN"));
    api({
      "/audit": [
        entry("3", "permission.group_granted", "2026-12-19T12:00:00.000Z", "Demo Gestor"),
        entry("2", "report.updated", "2026-12-19T09:00:00.000Z", "Demo Administrador"),
        entry("1", "user.created", "2026-12-18T09:00:00.000Z", null),
      ],
    });

    render(await AuditPage());

    const rows = screen.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(3);
    expect(within(rows[0]).getByText(/permissão concedida a grupo/i)).toBeInTheDocument();
    expect(within(rows[0]).getByText("Demo Gestor")).toBeInTheDocument();
    expect(within(rows[1]).getByText(/relatório atualizado/i)).toBeInTheDocument();
    expect(within(rows[2]).getByText(/usuário criado/i)).toBeInTheDocument();
  });

  it("falls back to the raw action name for an action it has no label for", async () => {
    getSession.mockResolvedValue(session("MANAGER"));
    api({ "/audit": [entry("1", "thing.happened", "2026-12-19T12:00:00.000Z", "Alguém")] });

    render(await AuditPage());

    expect(screen.getByText("thing.happened")).toBeInTheDocument();
  });

  it("is closed to USER", async () => {
    getSession.mockResolvedValue(session("USER"));

    await expect(AuditPage()).rejects.toThrow("NEXT_REDIRECT:/reports");
  });
});
