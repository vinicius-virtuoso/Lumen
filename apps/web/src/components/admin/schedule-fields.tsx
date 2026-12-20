"use client";

import { SCHEDULE_LIMITS } from "@lumen/shared";
import { useState } from "react";
import { Input } from "@/components/motion/input";
import { FormSelect } from "@/components/ui/form-select";
import { brasiliaHour, brasiliaWeekday, describeSchedule, hasTimeOfDay, utcHour, utcWeekday, WEEKDAYS } from "@/lib/format";
import type { RefreshSchedule, ScheduleFrequency } from "@/lib/types";

const OPTIONS: Array<{ value: ScheduleFrequency; label: string }> = [
  { value: "minutes", label: "A cada X minutos" },
  { value: "hours", label: "A cada X horas" },
  { value: "days", label: "A cada X dias" },
  { value: "daily", label: "Diária" },
  { value: "weekly", label: "Semanal" },
];

const WEEKDAY_OPTIONS = WEEKDAYS.map((label, value) => ({ value: String(value), label: label.charAt(0).toUpperCase() + label.slice(1) }));

const DEFAULT_INTERVAL: Record<ScheduleFrequency, number> = { minutes: 15, hours: 1, days: 2, daily: 1, weekly: 1 };

const inRange = (text: string, min: number, max: number) => text !== "" && Number.isInteger(Number(text)) && Number(text) >= min && Number(text) <= max;

/** The schedule form: pick how it repeats, then only the fields that mode needs. Times are in Brasília; the server action converts to UTC. */
export function ScheduleFields({ schedule }: { schedule: RefreshSchedule | null }) {
  const [frequency, setFrequency] = useState<ScheduleFrequency>(schedule?.frequency ?? "daily");
  const [interval, setInterval] = useState(String(schedule?.interval ?? DEFAULT_INTERVAL[schedule?.frequency ?? "daily"]));
  const [hour, setHour] = useState(schedule && hasTimeOfDay(schedule.frequency) ? String(Number(brasiliaHour(schedule.hour))) : "3");
  const [minute, setMinute] = useState(String(schedule?.minute ?? 0));
  // The weekday is shown in Brasília time too (the API stores it in UTC, next to the UTC hour).
  const [weekday, setWeekday] = useState(schedule?.weekday != null ? String(brasiliaWeekday(schedule.weekday, schedule.hour)) : "1");

  const limits = SCHEDULE_LIMITS[frequency];
  const showInterval = frequency === "minutes" || frequency === "hours" || frequency === "days";
  const showHour = hasTimeOfDay(frequency);
  const showMinute = frequency === "hours" || showHour;
  const showWeekday = frequency === "weekly";

  const valid =
    (!showInterval || inRange(interval, limits.min, limits.max)) && (!showHour || inRange(hour, 0, 23)) && (!showMinute || inRange(minute, 0, 59));
  const preview = valid
    ? describeSchedule({ frequency, hour: utcHour(Number(hour)), minute: Number(minute), interval: showInterval ? Number(interval) : 1, weekday: showWeekday ? utcWeekday(Number(weekday), Number(hour)) : null })
    : showInterval && !inRange(interval, limits.min, limits.max)
      ? `Use um intervalo de ${limits.min} a ${limits.max}.`
      : "Confira a hora (0 a 23) e o minuto (0 a 59).";

  return (
    <div className="flex flex-col gap-4">
      <FormSelect
        label="Repetir"
        name="frequency"
        defaultValue={schedule?.frequency ?? "daily"}
        options={OPTIONS}
        className="w-56"
        onChange={(value) => {
          const next = value as ScheduleFrequency;
          setFrequency(next);
          setInterval(String(DEFAULT_INTERVAL[next]));
        }}
      />
      {showWeekday ? (
        <FormSelect label="Dia da semana" name="weekday" defaultValue={weekday} options={WEEKDAY_OPTIONS} className="w-56" onChange={setWeekday} />
      ) : (
        <input type="hidden" name="weekday" value="" />
      )}
      <div className="flex flex-wrap items-start gap-3">
        {showInterval ? (
          <Input label={frequency === "minutes" ? "A cada (minutos)" : frequency === "hours" ? "A cada (horas)" : "A cada (dias)"} name="interval" type="number" min={limits.min} max={limits.max} value={interval} onChange={setInterval} required className="w-32" />
        ) : (
          <input type="hidden" name="interval" value="1" />
        )}
        {showHour ? <Input label="Hora (Brasília)" name="hour" type="number" min={0} max={23} value={hour} onChange={setHour} required className="w-32" /> : <input type="hidden" name="hour" value="0" />}
        {showMinute ? <Input label="Minuto" name="minute" type="number" min={0} max={59} value={minute} onChange={setMinute} required className="w-28" /> : <input type="hidden" name="minute" value="0" />}
      </div>
      <p className={valid ? "text-sm text-muted-foreground" : "text-sm text-destructive"} aria-live="polite">
        {valid ? `Vai rodar: ${preview.charAt(0).toLowerCase()}${preview.slice(1)}.` : preview}
      </p>
    </div>
  );
}
