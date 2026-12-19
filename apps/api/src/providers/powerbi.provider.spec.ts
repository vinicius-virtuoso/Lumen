import { createProvider } from "./providers.module";
import { PowerBiProvider } from "./powerbi.provider";
import { ReportRecord } from "./report-provider";

const CONFIG = { tenantId: "tenant-1", clientId: "client-1", clientSecret: "secret-1", workspaceId: "workspace-1" };
const REPORT_ID = "report-1";
const BASE = "https://api.powerbi.com/v1.0/myorg/groups/workspace-1";

const record = (over: Partial<ReportRecord> = {}): ReportRecord => ({
  id: "11111111-1111-4111-8111-111111111111",
  name: "Pipeline",
  description: null,
  isActive: true,
  externalRef: REPORT_ID,
  lastRefreshedAt: null,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  ...over,
});

type Call = { method: string; url: string; headers: Record<string, string>; body: string | undefined };

/** A scripted fetch: `routes` maps "METHOD url" to a response; every call is recorded. */
function fakeFetch(routes: Record<string, { status: number; body?: unknown }>) {
  const calls: Call[] = [];
  const fetchFn = (async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    calls.push({ method, url, headers: (init?.headers ?? {}) as Record<string, string>, body: init?.body as string | undefined });
    const route = routes[`${method} ${url}`];
    if (!route) throw new Error(`unexpected request: ${method} ${url}`);
    return new Response(route.body === undefined ? null : JSON.stringify(route.body), { status: route.status });
  }) as typeof fetch;
  return { fetchFn, calls };
}

const TOKEN_ROUTE = { status: 200, body: { access_token: "aad-token", expires_in: 3600 } };
const TOKEN_URL = "POST https://login.microsoftonline.com/tenant-1/oauth2/v2.0/token";
const REPORT_ROUTE = {
  status: 200,
  body: { id: REPORT_ID, name: "Pipeline", datasetId: "dataset-1", embedUrl: "https://app.powerbi.com/reportEmbed?reportId=report-1" },
};

describe("PowerBiProvider", () => {
  it("getViewModel requests an embed token and returns simulated: false with the embed details", async () => {
    const { fetchFn, calls } = fakeFetch({
      [TOKEN_URL]: TOKEN_ROUTE,
      [`GET ${BASE}/reports/${REPORT_ID}`]: REPORT_ROUTE,
      [`POST ${BASE}/reports/${REPORT_ID}/GenerateToken`]: {
        status: 200,
        body: { token: "embed-token", tokenId: "id-1", expiration: "2026-12-19T13:00:00Z" },
      },
    });
    const provider = new PowerBiProvider(CONFIG, fetchFn);

    const view = await provider.getViewModel(record());

    expect(view).toMatchObject({ title: "Pipeline", widgets: [], simulated: false, lastRefreshedAt: null });
    expect(view.embed).toEqual({
      reportId: REPORT_ID,
      embedUrl: "https://app.powerbi.com/reportEmbed?reportId=report-1",
      accessToken: "embed-token",
      expiresAt: new Date("2026-12-19T13:00:00Z"),
    });

    const tokenCall = calls[0];
    expect(tokenCall.body).toContain("grant_type=client_credentials");
    expect(tokenCall.body).toContain("client_id=client-1");
    expect(tokenCall.body).toContain("client_secret=secret-1");
    expect(tokenCall.body).toContain(encodeURIComponent("https://analysis.windows.net/powerbi/api/.default"));
    const generateCall = calls.find((c) => c.url.endsWith("/GenerateToken"))!;
    expect(generateCall.headers.Authorization).toBe("Bearer aad-token");
    expect(JSON.parse(generateCall.body!)).toEqual({ accessLevel: "View" });
  });

  it("refresh triggers a dataset refresh and maps 202 to succeeded", async () => {
    const { fetchFn, calls } = fakeFetch({
      [TOKEN_URL]: TOKEN_ROUTE,
      [`GET ${BASE}/reports/${REPORT_ID}`]: REPORT_ROUTE,
      [`POST ${BASE}/datasets/dataset-1/refreshes`]: { status: 202 },
    });

    const result = await new PowerBiProvider(CONFIG, fetchFn).refresh(record());

    expect(result).toMatchObject({ status: "succeeded", simulated: false });
    expect(JSON.parse(calls.find((c) => c.url.endsWith("/refreshes"))!.body!)).toEqual({ notifyOption: "NoNotification" });
  });

  it("refresh maps a rejected request to a failed result carrying the status and Power BI's message", async () => {
    const { fetchFn } = fakeFetch({
      [TOKEN_URL]: TOKEN_ROUTE,
      [`GET ${BASE}/reports/${REPORT_ID}`]: REPORT_ROUTE,
      [`POST ${BASE}/datasets/dataset-1/refreshes`]: { status: 429, body: { error: { message: "daily refresh limit reached" } } },
    });

    const result = await new PowerBiProvider(CONFIG, fetchFn).refresh(record());

    expect(result.status).toBe("failed");
    expect(result.message).toContain("429");
    expect(result.message).toContain("daily refresh limit reached");
  });

  it("reuses the Azure AD access token across calls", async () => {
    const { fetchFn, calls } = fakeFetch({
      [TOKEN_URL]: TOKEN_ROUTE,
      [`GET ${BASE}/reports/${REPORT_ID}`]: REPORT_ROUTE,
      [`POST ${BASE}/datasets/dataset-1/refreshes`]: { status: 202 },
    });
    const provider = new PowerBiProvider(CONFIG, fetchFn);

    await provider.refresh(record());
    await provider.refresh(record());

    expect(calls.filter((c) => c.url.includes("login.microsoftonline.com"))).toHaveLength(1);
  });

  it("rejects with a clear message when Azure AD refuses the credentials", async () => {
    const { fetchFn } = fakeFetch({ [TOKEN_URL]: { status: 401, body: { error: "invalid_client" } } });

    await expect(new PowerBiProvider(CONFIG, fetchFn).getViewModel(record())).rejects.toThrow(/authenticate/i);
  });

  it("rejects a report that has no Power BI report id", async () => {
    const { fetchFn } = fakeFetch({});

    await expect(new PowerBiProvider(CONFIG, fetchFn).getViewModel(record({ externalRef: null }))).rejects.toThrow(/Power BI report id/);
  });

  it("fromEnv throws naming every missing credential", () => {
    expect(() => PowerBiProvider.fromEnv({ POWERBI_TENANT_ID: "t" })).toThrow(
      /POWERBI_CLIENT_ID.*POWERBI_CLIENT_SECRET.*POWERBI_WORKSPACE_ID/s,
    );
  });

  it("createProvider builds the demo provider, rejects powerbi without credentials and rejects unknown names", () => {
    const saved = { ...process.env };
    for (const key of ["POWERBI_TENANT_ID", "POWERBI_CLIENT_ID", "POWERBI_CLIENT_SECRET", "POWERBI_WORKSPACE_ID"]) delete process.env[key];
    try {
      expect(createProvider("demo").id).toBe("demo");
      expect(() => createProvider("powerbi")).toThrow(/POWERBI_TENANT_ID/);
      expect(() => createProvider("nope")).toThrow(/REPORT_PROVIDER/);
    } finally {
      process.env = saved;
    }
  });
});
