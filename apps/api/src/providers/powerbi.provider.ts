import { RefreshResult, ReportProvider, ReportRecord, ReportViewModel } from "./report-provider";

export type PowerBiConfig = { tenantId: string; clientId: string; clientSecret: string; workspaceId: string };

const API = "https://api.powerbi.com/v1.0/myorg";
const SCOPE = "https://analysis.windows.net/powerbi/api/.default";
const REQUIRED_ENV = ["POWERBI_TENANT_ID", "POWERBI_CLIENT_ID", "POWERBI_CLIENT_SECRET", "POWERBI_WORKSPACE_ID"] as const;

type PowerBiReport = { id: string; name: string; datasetId: string; embedUrl: string };

/**
 * Embeds reports and refreshes datasets through the Power BI REST API (service principal, "app owns data").
 * Endpoints follow Microsoft's reference for Reports - Get Report In Group, Reports - Generate Token In Group and
 * Datasets - Refresh Dataset In Group.
 *
 * NOT VALIDATED against a real tenant: it is covered only by tests with a scripted HTTP client.
 */
export class PowerBiProvider implements ReportProvider {
  readonly id = "powerbi" as const;
  private cachedToken: { value: string; expiresAt: number } | null = null;

  constructor(
    private readonly config: PowerBiConfig,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  static fromEnv(env: Record<string, string | undefined> = process.env): PowerBiProvider {
    const missing = REQUIRED_ENV.filter((key) => !env[key]);
    if (missing.length > 0) throw new Error(`REPORT_PROVIDER=powerbi requires ${missing.join(", ")}`);
    return new PowerBiProvider({
      tenantId: env.POWERBI_TENANT_ID!,
      clientId: env.POWERBI_CLIENT_ID!,
      clientSecret: env.POWERBI_CLIENT_SECRET!,
      workspaceId: env.POWERBI_WORKSPACE_ID!,
    });
  }

  async getViewModel(report: ReportRecord): Promise<ReportViewModel> {
    const reportId = this.reportIdOf(report);
    const details = await this.getReport(reportId);
    const response = await this.call("POST", `/groups/${this.config.workspaceId}/reports/${reportId}/GenerateToken`, { accessLevel: "View" });
    if (!response.ok) throw new Error(await this.describeFailure("generate an embed token", response));
    const embedToken = (await response.json()) as { token: string; expiration: string };

    return {
      title: report.name,
      widgets: [],
      lastRefreshedAt: report.lastRefreshedAt,
      simulated: false,
      embed: {
        reportId,
        embedUrl: details.embedUrl,
        accessToken: embedToken.token,
        expiresAt: new Date(embedToken.expiration),
      },
    };
  }

  async refresh(report: ReportRecord): Promise<RefreshResult> {
    const details = await this.getReport(this.reportIdOf(report));
    const response = await this.call("POST", `/groups/${this.config.workspaceId}/datasets/${details.datasetId}/refreshes`, {
      notifyOption: "NoNotification",
    });
    if (response.status === 202) {
      return { status: "succeeded", simulated: false, message: "Atualização solicitada ao Power BI.", finishedAt: new Date() };
    }
    return { status: "failed", simulated: false, message: await this.describeFailure("refresh the dataset", response), finishedAt: new Date() };
  }

  private reportIdOf(report: ReportRecord): string {
    if (!report.externalRef) throw new Error(`Report "${report.name}" has no Power BI report id`);
    return report.externalRef;
  }

  private async getReport(reportId: string): Promise<PowerBiReport> {
    const response = await this.call("GET", `/groups/${this.config.workspaceId}/reports/${reportId}`);
    if (!response.ok) throw new Error(await this.describeFailure("read the report", response));
    return (await response.json()) as PowerBiReport;
  }

  private async call(method: "GET" | "POST", path: string, body?: unknown): Promise<Response> {
    return this.fetchFn(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${await this.accessToken()}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  /** Azure AD client-credentials token, cached until one minute before it expires. */
  private async accessToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expiresAt > Date.now()) return this.cachedToken.value;

    const response = await this.fetchFn(`https://login.microsoftonline.com/${this.config.tenantId}/oauth2/v2.0/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        scope: SCOPE,
      }).toString(),
    });
    if (!response.ok) throw new Error(`Could not authenticate with Azure AD (HTTP ${response.status})`);

    const { access_token, expires_in } = (await response.json()) as { access_token: string; expires_in: number };
    this.cachedToken = { value: access_token, expiresAt: Date.now() + (expires_in - 60) * 1000 };
    return access_token;
  }

  private async describeFailure(action: string, response: Response): Promise<string> {
    let detail = "";
    try {
      const body = (await response.json()) as { error?: { message?: string } | string };
      detail = typeof body.error === "string" ? body.error : (body.error?.message ?? "");
    } catch {
      /* empty or non-JSON body */
    }
    return `Power BI could not ${action} (HTTP ${response.status})${detail ? `: ${detail}` : ""}`;
  }
}
