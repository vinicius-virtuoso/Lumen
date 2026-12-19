/** Shapes of what the API returns for reports (JSON, so dates are ISO strings). */
export type ReportSummary = { id: string; name: string; description: string | null; isActive: boolean };

export type Widget = {
  kind: "kpi" | "line" | "bar";
  title: string;
  data: Array<{ label: string; value: number }>;
};

export type ReportView = {
  title: string;
  widgets: Widget[];
  lastRefreshedAt: string | null;
  simulated: boolean;
  embed?: { reportId: string; embedUrl: string; expiresAt: string };
};
