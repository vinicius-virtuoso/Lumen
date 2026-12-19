/** Every application table; used to wipe the database in tests and in the demo reset. */
export const ALL_TABLES = [
  "audit_log",
  "refresh_runs",
  "refresh_schedules",
  "report_user_permissions",
  "report_group_permissions",
  "reports",
  "group_members",
  "groups",
  "refresh_tokens",
  "users",
] as const;
