ALTER TYPE "public"."refresh_frequency" ADD VALUE 'minutes';--> statement-breakpoint
ALTER TYPE "public"."refresh_frequency" ADD VALUE 'hours';--> statement-breakpoint
ALTER TYPE "public"."refresh_frequency" ADD VALUE 'days';--> statement-breakpoint
ALTER TABLE "refresh_schedules" ADD COLUMN "minute" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "refresh_schedules" ADD COLUMN "interval_value" integer DEFAULT 1 NOT NULL;