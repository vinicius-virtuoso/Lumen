const DAY_MS = 24 * 60 * 60 * 1000;

/** The first run at `hour`:00 UTC strictly after `now`. */
export function firstRunAt(now: Date, hour: number): Date {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), hour);
  return new Date(today > now.getTime() ? today : today + DAY_MS);
}

/** The next slot after `now`, stepping from the slot that was due so the hour never drifts. */
export function advance(due: Date, frequency: "daily" | "weekly", now: Date): Date {
  const step = (frequency === "daily" ? 1 : 7) * DAY_MS;
  let next = due.getTime() + step;
  while (next <= now.getTime()) next += step;
  return new Date(next);
}
