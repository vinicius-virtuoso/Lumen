"use client";

import { useState } from "react";
import { Input } from "@/components/motion/input";


/** The hour is typed in Brasília time; the server action converts it to the UTC the API stores. */
export function ScheduleHour({ defaultValue }: { defaultValue: number }) {
  const [hour, setHour] = useState(String(defaultValue));
  const parsed = Number(hour);
  const valid = hour !== "" && Number.isInteger(parsed) && parsed >= 0 && parsed <= 23;

  return (
    <div className="relative">
      <Input label="Hora (Brasília)" name="hour" type="number" min={0} max={23} value={hour} onChange={setHour} required className="w-32" />
      <p className="absolute top-full left-0 mt-1 text-xs whitespace-nowrap text-muted-foreground" aria-live="polite">
        {valid ? `${String(parsed).padStart(2, "0")}:00, horário de Brasília` : "Use uma hora de 0 a 23."}
      </p>
    </div>
  );
}
