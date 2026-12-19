import { formatNumber } from "@/lib/format";
import type { Widget } from "@/lib/types";
import { DataTable } from "./data-table";

export function BarChart({ title, data }: Pick<Widget, "title" | "data">) {
  const max = Math.max(...data.map((point) => point.value)) || 1;

  return (
    <>
      <div role="img" aria-label={title} className="flex flex-col gap-3">
        {data.map((point) => (
          <div key={point.label} aria-hidden className="grid grid-cols-[7rem_minmax(0,1fr)_4rem] items-center gap-3 text-sm">
            <span className="truncate text-muted">{point.label}</span>
            <span className="h-3 rounded-full bg-surface-raised">
              <span className="block h-3 rounded-full bg-gradient-to-r from-ember to-amber" style={{ width: `${(point.value / max) * 100}%` }} />
            </span>
            <span className="text-right tabular-nums">{formatNumber(point.value)}</span>
          </div>
        ))}
      </div>
      <DataTable title={title} data={data} />
    </>
  );
}
