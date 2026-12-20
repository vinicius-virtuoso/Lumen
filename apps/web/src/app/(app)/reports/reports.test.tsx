// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const apiFetch = vi.fn();
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return { ...actual, apiFetch: (...args: unknown[]) => apiFetch(...args) };
});
vi.mock("next/navigation", () => ({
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

import { ApiError } from "@/lib/api";
import ReportPage from "@/app/(viewer)/reports/[id]/page";
import ReportsPage from "./page";

const view = (over: Record<string, unknown> = {}) => ({
  title: "Pipeline de vendas",
  simulated: true,
  lastRefreshedAt: "2026-12-19T06:00:00.000Z",
  widgets: [
    { kind: "kpi", title: "Receita prevista", data: [{ label: "Total", value: 1284000 }] },
    { kind: "line", title: "Receita por mês", data: [{ label: "Jan", value: 82 }, { label: "Fev", value: 91 }] },
    { kind: "bar", title: "Oportunidades por etapa", data: [{ label: "Prospecção", value: 42 }, { label: "Proposta", value: 18 }] },
  ],
  ...over,
});
const params = (id = "11111111-1111-4111-8111-111111111111") => ({ params: Promise.resolve({ id }) });

// A block body on purpose: a hook that returns a function is run by vitest as a cleanup after each test.
beforeEach(() => {
  apiFetch.mockReset();
});

describe("reports list", () => {
  it("renders only the items returned by the API, each linking to its report", async () => {
    apiFetch.mockResolvedValue([
      { id: "a", name: "Pipeline de vendas", description: "Funil comercial", isActive: true },
      { id: "b", name: "Fluxo de caixa", description: null, isActive: true },
    ]);

    render(await ReportsPage());

    expect(apiFetch).toHaveBeenCalledWith("/reports");
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/reports/a", "/reports/b"]);
    expect(screen.getByText("Funil comercial")).toBeInTheDocument();
    expect(screen.queryByText(/estoque/i)).not.toBeInTheDocument();
  });

  it("says there is nothing to see when the API returns no reports", async () => {
    apiFetch.mockResolvedValue([]);

    render(await ReportsPage());

    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.getByText(/nenhum relatório disponível/i)).toBeInTheDocument();
  });

  it("marks a deactivated report so managers can tell it apart", async () => {
    apiFetch.mockResolvedValue([{ id: "a", name: "Antigo", description: null, isActive: false }]);

    render(await ReportsPage());

    expect(screen.getByText(/desativado/i)).toBeInTheDocument();
  });
});

describe("report page", () => {
  it('shows a visible "simulado" badge when simulated is true', async () => {
    apiFetch.mockResolvedValue(view({ simulated: true }));

    render(await ReportPage(params()));

    expect(screen.getByText(/dados simulados/i)).toBeVisible();
  });

  it("shows no simulated badge when the data is real", async () => {
    apiFetch.mockResolvedValue(view({ simulated: false }));

    render(await ReportPage(params()));

    expect(screen.queryByText(/simulados/i)).not.toBeInTheDocument();
  });

  it("asks the API for the report in the URL", async () => {
    apiFetch.mockResolvedValue(view());

    render(await ReportPage(params("22222222-2222-4222-8222-222222222222")));

    expect(apiFetch).toHaveBeenCalledWith("/reports/22222222-2222-4222-8222-222222222222/view");
  });

  it("renders the title, the KPI value and one chart per line and bar widget", async () => {
    apiFetch.mockResolvedValue(view());

    render(await ReportPage(params()));

    expect(screen.getByRole("heading", { level: 1, name: "Pipeline de vendas" })).toBeInTheDocument();
    expect(screen.getByText(/1\.284\.000/)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /receita por mês/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /oportunidades por etapa/i })).toBeInTheDocument();
  });

  it("gives screen readers each chart's values as a table", async () => {
    apiFetch.mockResolvedValue(view());

    render(await ReportPage(params()));

    const table = screen.getByRole("table", { name: /dados de oportunidades por etapa/i });
    expect(within(table).getByText("Prospecção")).toBeInTheDocument();
    expect(within(table).getByText("42")).toBeInTheDocument();
  });

  it("shows the last refresh time, or says there was none", async () => {
    apiFetch.mockResolvedValue(view({ lastRefreshedAt: null }));

    render(await ReportPage(params()));

    expect(screen.getByText(/sem atualização registrada/i)).toBeInTheDocument();
  });

  it("shows a not-found state when the API returns 404", async () => {
    apiFetch.mockRejectedValue(new ApiError(404, "Report not found"));

    await expect(ReportPage(params())).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("shows the same not-found state for an id that is not a UUID (API 400)", async () => {
    apiFetch.mockRejectedValue(new ApiError(400, "Validation failed (uuid is expected)"));

    await expect(ReportPage(params("nope"))).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("does not hide other API failures behind a not-found page", async () => {
    apiFetch.mockRejectedValue(new ApiError(500, "boom"));

    await expect(ReportPage(params())).rejects.toThrow("boom");
  });

  it("explains that Power BI embedding is not available in this build when the API returns embed details", async () => {
    apiFetch.mockResolvedValue(
      view({ simulated: false, widgets: [], embed: { reportId: "r", embedUrl: "https://app.powerbi.com/x", accessToken: "t", expiresAt: "2026-12-19T13:00:00Z" } }),
    );

    render(await ReportPage(params()));

    expect(screen.getByText(/visualização do power bi não está disponível/i)).toBeInTheDocument();
    expect(screen.queryByText("t")).not.toBeInTheDocument();
  });
});
