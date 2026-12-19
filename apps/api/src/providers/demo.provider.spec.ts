import { DEMO_REPORTS } from "../db/seed";
import { DemoProvider } from "./demo.provider";
import { ReportRecord } from "./report-provider";

const record = (over: Partial<ReportRecord> = {}): ReportRecord => ({
  id: "11111111-1111-4111-8111-111111111111",
  name: "Qualquer relatório",
  description: null,
  isActive: true,
  externalRef: null,
  lastRefreshedAt: null,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  ...over,
});

describe("DemoProvider", () => {
  const provider = new DemoProvider();

  it("identifies itself as the demo provider", () => {
    expect(provider.id).toBe("demo");
  });

  it.each(DEMO_REPORTS.map((r) => [r.key, r.name]))(
    "returns a simulated view model with widgets for sample %s",
    async (key, name) => {
      const view = await provider.getViewModel(record({ name, externalRef: key }));

      expect(view.simulated).toBe(true);
      expect(view.title).toBe(name);
      expect(view.widgets.length).toBeGreaterThanOrEqual(3);
      expect(view.widgets.every((w) => w.data.length > 0)).toBe(true);
    },
  );

  it("builds a deterministic generic view for a report without a sample key", async () => {
    const a = await provider.getViewModel(record());
    const b = await provider.getViewModel(record());
    const other = await provider.getViewModel(record({ id: "22222222-2222-4222-8222-222222222222" }));

    expect(a.simulated).toBe(true);
    expect(a.widgets.length).toBeGreaterThanOrEqual(1);
    expect(b).toEqual(a);
    expect(other.widgets).not.toEqual(a.widgets);
  });

  it("passes the stored lastRefreshedAt through to the view model", async () => {
    const at = new Date("2026-12-01T06:00:00Z");

    const view = await provider.getViewModel(record({ lastRefreshedAt: at }));

    expect(view.lastRefreshedAt).toEqual(at);
  });

  it("refresh returns a succeeded, simulated result", async () => {
    const result = await provider.refresh(record());

    expect(result).toMatchObject({ status: "succeeded", simulated: true });
    expect(result.finishedAt).toBeInstanceOf(Date);
  });
});
