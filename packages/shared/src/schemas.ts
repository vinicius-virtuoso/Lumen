import { z } from "zod";
import { ROLES } from "./roles";

const email = z.string().trim().toLowerCase().email();

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(200),
});

export const demoLoginSchema = z.object({
  role: z.enum(ROLES),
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

export const scheduleSchema = z.object({
  frequency: z.enum(["daily", "weekly"]),
  hour: z.number().int().min(0).max(23),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type CreateGroupInput = z.infer<typeof createGroupSchema>;
export type CreateReportInput = z.infer<typeof createReportSchema>;
export type UpdateReportInput = z.infer<typeof updateReportSchema>;
export type PermissionTargetInput = z.infer<typeof permissionTargetSchema>;
export type ScheduleInput = z.infer<typeof scheduleSchema>;
