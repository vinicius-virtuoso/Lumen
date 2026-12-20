import type { Role } from "@lumen/shared";

/** Shapes of what the API returns (JSON, so dates are ISO strings). */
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

export type Person = { id: string; name: string; email: string };
export type AdminUser = Person & { role: Role };
export type Group = { id: string; name: string; members: Person[] };
export type ReportPermissions = { groups: Array<{ id: string; name: string }>; users: Person[] };

export type RefreshRun = {
  id: string;
  startedAt: string;
  status: "succeeded" | "failed";
  simulated: boolean;
  trigger: "manual" | "scheduled";
  message: string | null;
};
export type ScheduleFrequency = "minutes" | "hours" | "days" | "daily" | "weekly";
/** hour and weekday (0 = Sunday) are UTC; minute and interval have the meaning given by the frequency (see SCHEDULE_LIMITS in @lumen/shared). */
export type RefreshSchedule = { reportId: string; frequency: ScheduleFrequency; hour: number; minute: number; interval: number; weekday?: number | null; nextRunAt: string };
export type RefreshState = { schedule: RefreshSchedule | null; runs: RefreshRun[] };

export type AuditEntry = {
  id: string;
  actorId: string | null;
  actorName: string | null;
  action: string;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown> | null;
  /** Names of the item, person and group the entry is about, when known. */
  names: { target?: string; user?: string; group?: string };
  createdAt: string;
};
