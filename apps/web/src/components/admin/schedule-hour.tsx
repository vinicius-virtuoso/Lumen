"use client";

import { useState } from "react";
import { Input } from "@/components/motion/input";
import { brasiliaHour } from "@/lib/format";


/** The schedule hour is stored in UTC; this shows the Brasília hour it means, as the person types. */
export function ScheduleHour({ defaultValue }: { defaultValue: number }) {
  const [hour, setHour] = useState(String(defaultValue));
  const parsed = Number(hour);
  const valid = hour !== "" && Number.isInteger(parsed) && parsed >= 0 && parsed <= 23;

  return (
    <div className="relative">
      <Input label="Hora (UTC)" name="hour" type="number" min={0} max={23} value={hour} onChange={setHour} required className="w-28" />
      <p className="absolute top-full left-0 mt-1 text-xs whitespace-nowrap text-muted-foreground" aria-live="polite">
        {valid ? `${brasiliaHour(parsed)}:00 em Brasília` : "Use uma hora de 0 a 23."}
      </p>
    </div>
  );
}
