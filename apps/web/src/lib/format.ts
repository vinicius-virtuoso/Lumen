const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

export const formatNumber = (value: number) => number.format(value);

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

/** The Brasília hour for a UTC hour (Brasília has had no daylight saving since 2019: fixed UTC-3). */
export const brasiliaHour = (utcHour: number) => String((((utcHour - 3) % 24) + 24) % 24).padStart(2, "0");

/** The UTC hour (what the API stores) for a Brasília hour. */
export const utcHour = (brasiliaHour: number) => (brasiliaHour + 3) % 24;

/** The UTC weekday (0 = Sunday) of a Brasília weekday and hour: from 21:00 on, Brasília is already the next day in UTC. */
export const utcWeekday = (brasiliaWeekday: number, brasiliaHour: number) => (brasiliaWeekday + (brasiliaHour + 3 >= 24 ? 1 : 0)) % 7;

/** The Brasília weekday of a UTC weekday and hour: before 03:00 UTC, Brasília is still the previous day. */
export const brasiliaWeekday = (utcWeekdayValue: number, utcHourValue: number) => (utcWeekdayValue - (utcHourValue < 3 ? 1 : 0) + 7) % 7;

export const WEEKDAYS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"] as const;

/** Frequencies that run at a time of day (the others repeat from the moment they are saved). */
export const hasTimeOfDay = (frequency: string) => frequency === "days" || frequency === "daily" || frequency === "weekly";

const clock = (utcHourValue: number, minute: number) => `${brasiliaHour(utcHourValue)}:${String(minute).padStart(2, "0")}`;
const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

/** The schedule in words, with the time of day in Brasília (the schedule stores UTC). */
export function describeSchedule(schedule: { frequency: string; hour: number; minute: number; interval: number; weekday?: number | null }): string {
  const { frequency, hour, minute, interval, weekday } = schedule;
  switch (frequency) {
    case "minutes":
      return interval === 1 ? "A cada minuto" : `A cada ${interval} minutos`;
    case "hours":
      return `${interval === 1 ? "Toda hora" : `A cada ${interval} horas`}, no minuto ${minute}`;
    case "days":
      return `A cada ${plural(interval, "dia", "dias")} às ${clock(hour, minute)} (Brasília)`;
    case "weekly": {
      if (weekday == null) return `Semanal às ${clock(hour, minute)} (Brasília)`;
      const day = brasiliaWeekday(weekday, hour);
      return `${day === 0 || day === 6 ? "Todo" : "Toda"} ${WEEKDAYS[day]} às ${clock(hour, minute)} (Brasília)`;
    }
    default:
      return `Diária às ${clock(hour, minute)} (Brasília)`;
  }
}

/** Up to two initials of a name, for avatars. */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
