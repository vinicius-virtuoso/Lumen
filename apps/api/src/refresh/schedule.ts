import type { ScheduleInput } from "@lumen/shared";

const MIN_MS = 60 * 1000;
const HOUR_MS = 60 * MIN_MS;
const DAY_MS = 24 * HOUR_MS;

/** What decides when a schedule fires (the columns of a refresh_schedules row). */
export type ScheduleSpec = Pick<ScheduleInput, "frequency" | "hour" | "minute" | "interval"> & { weekday?: number | null };

const stepOf = (spec: ScheduleSpec) =>
  ({ minutes: spec.interval * MIN_MS, hours: spec.interval * HOUR_MS, days: spec.interval * DAY_MS, daily: DAY_MS, weekly: 7 * DAY_MS })[spec.frequency];

/**
 * The first run strictly after `now`.
 * minutes: one interval from now. hours: the next hh:`minute` slot. days, daily, weekly: the next `hour`:`minute` UTC.
 * weekly with a weekday: the next `hour`:`minute` UTC on that weekday (0 = Sunday).
 */
export function firstRunAt(now: Date, spec: ScheduleSpec): Date {
  if (spec.frequency === "minutes") return new Date(now.getTime() + stepOf(spec));
  const hourly = spec.frequency === "hours";
  const slot = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hourly ? now.getUTCHours() : spec.hour, spec.minute);
  if (spec.frequency === "weekly" && spec.weekday != null) {
    const daysAhead = (spec.weekday - new Date(slot).getUTCDay() + 7) % 7;
    const onWeekday = slot + daysAhead * DAY_MS;
    return new Date(onWeekday > now.getTime() ? onWeekday : onWeekday + 7 * DAY_MS);
  }
  return new Date(slot > now.getTime() ? slot : slot + (hourly ? HOUR_MS : DAY_MS));
}

/** The next slot after `now`, stepping from the slot that was due so the time of day never drifts. */
export function advance(due: Date, spec: ScheduleSpec, now: Date): Date {
  const step = stepOf(spec);
  const missed = Math.floor((now.getTime() - due.getTime()) / step) + 1;
  return new Date(due.getTime() + Math.max(1, missed) * step);
}
