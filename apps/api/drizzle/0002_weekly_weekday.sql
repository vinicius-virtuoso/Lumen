ALTER TABLE "refresh_schedules" ADD COLUMN "weekday" integer;--> statement-breakpoint
-- Existing weekly schedules already fire on a fixed weekday: the one their next run falls on.
UPDATE "refresh_schedules" SET "weekday" = EXTRACT(DOW FROM "next_run_at" AT TIME ZONE 'UTC')::int WHERE "frequency" = 'weekly';
