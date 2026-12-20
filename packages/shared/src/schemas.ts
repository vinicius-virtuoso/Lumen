import { z } from "zod";
import { ROLES } from "./roles";

const email = z.string().trim().toLowerCase().email();

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(200),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1).max(500),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email,
  password: z.string().min(12).max(200),
  role: z.enum(ROLES),
});

export const updateUserSchema = createUserSchema.partial().omit({ password: true });

export const createGroupSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const createReportSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const updateReportSchema = createReportSchema.partial();

export const permissionTargetSchema = z.object({
  targetType: z.enum(["group", "user"]),
  targetId: z.string().uuid(),
});

/** Allowed interval per frequency: minutes (every N min), hours (every N h at minute M), days (every N days at hh:mm). */
export const SCHEDULE_LIMITS = {
  minutes: { min: 5, max: 720 },
  hours: { min: 1, max: 48 },
  days: { min: 1, max: 60 },
  daily: { min: 1, max: 1 },
  weekly: { min: 1, max: 1 },
} as const;

export const scheduleSchema = z
  .object({
    frequency: z.enum(["minutes", "hours", "days", "daily", "weekly"]),
    /** UTC hour; ignored by "minutes" and "hours". */
    hour: z.number().int().min(0).max(23).default(0),
    minute: z.number().int().min(0).max(59).default(0),
    interval: z.number().int().min(1).default(1),
    /** UTC weekday, 0 = Sunday. Only "weekly" uses it; without one, weekly repeats every 7 days from the first run. */
    weekday: z.number().int().min(0).max(6).optional(),
  })
  .superRefine((value, ctx) => {
    const { min, max } = SCHEDULE_LIMITS[value.frequency];
    if (value.interval < min || value.interval > max) ctx.addIssue({ code: "custom", path: ["interval"], message: `interval must be between ${min} and ${max}` });
  })
  .transform((value) => (value.frequency === "weekly" ? value : { ...value, weekday: undefined }));

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type CreateReportInput = z.infer<typeof createReportSchema>;
export type UpdateReportInput = z.infer<typeof updateReportSchema>;
export type PermissionTargetInput = z.infer<typeof permissionTargetSchema>;
export type ScheduleInput = z.infer<typeof scheduleSchema>;
