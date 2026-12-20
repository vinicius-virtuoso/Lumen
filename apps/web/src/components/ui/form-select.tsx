"use client";

import { useEffect, useRef, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/motion/select";

export type FormSelectOption = { value: string; label: string; disabled?: boolean };

/** The beUI select, usable inside a plain form: the chosen value is also sent under `name` as a hidden field. */
export function FormSelect({
  name,
  label,
  options,
  defaultValue,
  placeholder = "Escolha",
  hideLabel = false,
  onChange,
  className,
}: {
  name: string;
  label: string;
  options: FormSelectOption[];
  defaultValue?: string;
  placeholder?: string;
  /** Keep the label for screen readers only (for a select inside a table row). */
  hideLabel?: boolean;
  className?: string;
  /** Called with the new value when the person picks an option. */
  onChange?: (value: string) => void;
}) {
  const [value, setValue] = useState(defaultValue ?? "");
  const field = useRef<HTMLInputElement>(null);

  // form.reset() only clears real fields: bring the select back to its default with it.
  useEffect(() => {
    const form = field.current?.form;
    const reset = () => setValue(defaultValue ?? "");
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [defaultValue]);

  return (
    <div className={className}>
      <span className={hideLabel ? "sr-only" : "mb-2 block text-sm font-medium"}>{label}</span>
      <Select value={value} onValueChange={(next) => { setValue(next); onChange?.(next); }}>
        <SelectTrigger>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <input ref={field} type="hidden" name={name} value={value} />
    </div>
  );
}
